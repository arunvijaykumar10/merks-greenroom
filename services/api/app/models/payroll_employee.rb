class PayrollEmployee < ApplicationRecord
  belongs_to :payroll_run
  belongs_to :payee
  belongs_to :selected_pay_rate, class_name: 'PayeePayRate', optional: true
  has_one :payroll_line_item, as: :payrollable, dependent: :destroy
  before_validation :set_default_base_rate, on: :create
  after_create :setup_payroll_employee
  after_update :update_association_percentages, if: :saved_change_to_selected_pay_rate_id?

  has_many :payroll_line_items, as: :payrollable, dependent: :destroy
  has_many :payroll_increments, dependent: :destroy
  has_many :payroll_salary_adjustments, dependent: :destroy
  has_many :payroll_deductions
  has_many :payroll_allowances, dependent: :destroy
  has_many :payroll_reimbursements, as: :reimbursable, dependent: :destroy

  before_destroy :clear_line_item_reference, prepend: true
  before_destroy :delete_deductions_directly, prepend: true
  before_destroy :clear_component_line_item_references, prepend: true
  before_destroy :cleanup_associated_third_parties, prepend: true
  has_many :tax_withholdings, through: :payroll_line_item
  has_many :employer_fringes, through: :payroll_line_item
  has_many :payroll_employee_third_party_associations, dependent: :destroy
  has_many :associated_third_parties, through: :payroll_employee_third_party_associations, source: :payroll_third_party

  validates :payee_id, uniqueness: { scope: :payroll_run_id }
  validates :base_rate, :rate_type, presence: true
  validates :base_rate, numericality: { greater_than_or_equal_to: 0 }
  validates :base_units, numericality: { greater_than: 0 }
  validates :calculation_context, inclusion: { in: %w[current_period catch_up] }
  validate :ensure_positive_net_pay, on: :update
  validate :hours_within_frequency_limit
  validate :validate_total_deductions, on: :update

  before_destroy :clear_foreign_key_references
  after_destroy :queue_checkhq_deletion
  after_destroy :reset_union_summary_status
  after_save :reset_union_summary_status, if: :should_reset_union_summary?

  def hourly_rate
    selected_pay_rate&.hourly_rate
  end

  def recalculate!
    calculate_and_save
    employer_fringes.each(&:save!)
    payroll_run.calculate_totals!
  end

  def classification
    union_name.presence || department || 'Non-Union'
  end

  private

  def delete_deductions_directly
    PayrollDeduction.where(payroll_employee_id: id).delete_all
  rescue StandardError => e
    Rails.logger.error "Failed to delete deductions: #{e.message}"
    throw :abort
  end

  def clear_component_line_item_references
    # Delete components directly since they have NOT NULL constraints
    line_item_ids = payroll_line_items.ids
    return if line_item_ids.empty?

    PayrollIncrement.where(payroll_line_item_id: line_item_ids).delete_all
    PayrollSalaryAdjustment.where(payroll_line_item_id: line_item_ids).delete_all
    PayrollAllowance.where(payroll_line_item_id: line_item_ids).delete_all
    PayrollReimbursement.where(payroll_line_item_id: line_item_ids).delete_all
  rescue StandardError => e
    Rails.logger.error "Failed to clear component references: #{e.message}"
    throw :abort
  end

  def set_default_base_rate
    engagement = payee&.internal_payee_engagement
    return unless engagement

    company = payroll_run.company
    pay_rates = case company.union_transition_status
                when 'stable'
                  engagement.payee_pay_rates.kept.active_records
                when 'complete'
                  target_date = (company.effective_start_date - 1.day).strftime('%Y-%m-%d')
                  engagement.payee_pay_rates.kept.where(effective_end_date: target_date)
                else
                  engagement.payee_pay_rates.kept
                end

    pay_rate = pay_rates.find_by(classification: 'default') || pay_rates.order(:created_at).last
    return unless pay_rate&.amount&.positive?

    # Set selected_pay_rate_id if not already set
    self.selected_pay_rate_id ||= pay_rate.id

    # Only set base_rate and rate_type if not provided
    return if base_rate.present? && base_rate.positive?

    # Convert pay rate to payroll frequency
    converted_rate = convert_pay_rate_to_frequency(pay_rate.amount, pay_rate.period)
    self.base_rate = converted_rate
    self.rate_type = pay_rate.period
  end

  def convert_pay_rate_to_frequency(amount, period)
    payroll_frequency = payroll_run&.frequency || 'weekly'
    PayRateConversion.convert_to_payroll_frequency(amount, period, payroll_frequency)
  end

  def setup_payroll_employee
    self.gross_base = base_rate
    save_without_callbacks

    create_line_item
    create_increments_from_onboarding
    create_allowances_from_onboarding
    create_salary_adjustments_from_union_rules
    create_deductions
    create_employer_fringes
    calculate_and_save
  end

  def save_without_callbacks
    update_columns(gross_base: gross_base)
  end

  def create_line_item
    line_item = create_payroll_line_item
    update_column(:payroll_line_item_id, line_item.id)
  end

  def create_increments_from_onboarding
    engagement = payee.internal_payee_engagement
    return unless engagement

    line_item = payroll_line_item
    company = payroll_run.company

    # Filter PayeeAdjustments based on company union transition status
    adjustments = case company.union_transition_status
                  when 'stable'
                    PayeeAdjustment.kept.where(internal_payee_engagement: engagement, adjustment_type: 'increment').active_records
                  when 'complete'
                    target_date = (company.effective_start_date - 1.day).strftime('%Y-%m-%d')
                    PayeeAdjustment.kept.where(internal_payee_engagement: engagement, adjustment_type: 'increment', effective_end_date: target_date)
                  else
                    PayeeAdjustment.kept.where(internal_payee_engagement: engagement, adjustment_type: 'increment')
                  end

    adjustments.find_each do |adj|
      converted_amount = convert_pay_rate_to_frequency(adj.amount, adj.frequency)
      payroll_increments.create!(
        payroll_line_item: line_item,
        increment_type: adj.category,
        rate: adj.amount,
        units: 1.0,
        amount: converted_amount
      )
    end
  end

  def create_allowances_from_onboarding
    engagement = payee.internal_payee_engagement
    return unless engagement

    line_item = payroll_line_item

    PayeeAdjustment.kept.where(internal_payee_engagement: engagement, adjustment_type: 'allowance').find_each do |adj|
      converted_amount = convert_pay_rate_to_frequency(adj.amount, adj.frequency)
      allowance_attrs = {
        payroll_line_item: line_item,
        allowance_type: adj.category,
        amount: converted_amount
      }

      if payee.payable.company.has_class_codes?
        allowance_attrs[:cost_code] = adj.cost_code
        allowance_attrs[:class_code] = adj.cost_code
      end

      payroll_allowances.create!(allowance_attrs)
    end
  end

  def create_salary_adjustments_from_union_rules
    engagement = payee.internal_payee_engagement
    return unless engagement

    union_config = engagement.payee_union_config
    return unless union_config&.union_association

    parser = union_parser_for(union_config)
    return unless parser

    line_item = payroll_line_item

    parser.parsed_salary_adjustments.each do |adj|
      category = SalaryAdjustmentCategory.find_by(code: adj[:category_code])
      next unless category

      rate = calculate_adjustment_rate(adj)
      next unless rate&.positive?

      payroll_salary_adjustments.find_or_create_by!(
        payroll_line_item: line_item,
        salary_adjustment_category: category
      ) do |sa|
        sa.rate = rate
        sa.units = 1.0
        sa.prorate_data = { auto_populated: true }
      end
    end
  end

  def calculate_adjustment_rate(adj)
    case adj[:rate_type]
    when :percentage
      case adj[:basis]
      when 'base_salary'
        (base_rate * adj[:rate_value] / 100.0).round(2)
      when 'gross_wages'
        (gross_base * adj[:rate_value] / 100.0).round(2)
      end
    when :flat_amount
      adj[:rate_value]
    end
  end

  def create_deductions
    return if payroll_deductions.exists? # Prevent duplicates

    engagement = payee.internal_payee_engagement
    return unless engagement

    set_classification(engagement)

    line_item = payroll_line_item
    create_401k_deduction(engagement, line_item)
    create_union_dues_deduction(engagement, line_item)
  end

  def set_classification(engagement)
    if engagement.payee_union_config&.union_association
      update_columns(union_name: engagement.payee_union_config.union_association.name)
    else
      update_columns(department: 'General')
    end
  end

  def create_401k_deduction(engagement, line_item)
    benefits = engagement.benefits || {}

    # Support both benefit structure formats
    opted_in = benefits.dig('401k', 'optin') == true || benefits['opt_in_401k'] == true
    return unless opted_in

    percentage = (benefits.dig('401k', 'percentage') || benefits['opt_in_401k_percentage']).to_f
    return if percentage <= 0

    payroll_deductions.create!(
      payroll_line_item: line_item,
      deduction_category: 'pre_tax',
      deduction_type: '401k',
      rate: percentage,
      source: 'default'
    )
  end

  def create_union_dues_deduction(engagement, line_item)
    union_config = engagement.payee_union_config
    return unless union_config&.is_union_member && union_config.union_association

    parser = union_parser_for(union_config)
    return unless parser

    dues = parser.dues_rate
    return unless dues && dues[:rate]&.positive?

    payroll_deductions.create!(
      payroll_line_item: line_item,
      deduction_category: 'pre_tax',
      deduction_type: "#{union_config.union_association.code}-Dues",
      rate: dues[:rate],
      source: 'default'
    )
  end

  def union_parser_for(union_config)
    union = union_config.union_association
    return nil unless union

    # Resolve the company's union configuration to get the correct agreement type
    company = payroll_run.company
    company_union_config = company.union_config_for(union)
    mapped_agreement_type = company_union_config&.rule_agreement_type
    return nil unless mapped_agreement_type

    # Find the rule version matching this payee's job title AND the company's agreement type
    rule_version = UnionRuleVersion.current_rule(
      union: union,
      access_role: union_config.job_title,
      agreement_type: mapped_agreement_type
    )
    return nil unless rule_version

    UnionRuleParser.for(union_code: union.code, agreement_type: rule_version.agreement_type)
                   .new(rule_version)
  rescue UnionRuleParser::UnknownUnionError
    nil
  end

  def create_employer_fringes
    return unless payee.employee? || payee.loanout?

    line_item = payroll_line_item
    line_item.employer_fringes.create!(fringe_type: 'greenroom_fee', rate: 0.5, calculation_basis: 'gross_wages', source: 'internal')

    engagement = payee.internal_payee_engagement
    return unless engagement

    union_config = engagement.payee_union_config
    return unless union_config&.union_association

    parser = union_parser_for(union_config)
    return unless parser

    union = union_config.union_association
    create_health_fund_fringe(parser, line_item, union)
    create_pension_fringe(parser, line_item, union)
    create_annuity_fringe(parser, line_item, union)
    create_401k_match_fringe(parser, line_item, union)
  end

  def create_health_fund_fringe(parser, line_item, union)
    health = parser.health_fund_rate
    return unless health

    line_item.employer_fringes.create!(fringe_type: 'health_fund', rate: health[:rate], calculation_basis: 'flat_amount',
                                       union_name: union.name, source: 'internal')
  end

  def create_pension_fringe(parser, line_item, union)
    pension = parser.pension_rate
    return unless pension && pension[:rate]&.positive?

    line_item.employer_fringes.create!(fringe_type: 'pension', rate: pension[:rate], calculation_basis: 'gross_wages',
                                       union_name: union.name, source: 'internal')
  end

  def create_annuity_fringe(parser, line_item, union)
    annuity = parser.annuity_rate
    return unless annuity && annuity[:rate]&.positive?

    line_item.employer_fringes.create!(fringe_type: 'annuity', rate: annuity[:rate], calculation_basis: 'gross_wages',
                                       union_name: union.name, source: 'internal')
  end

  def create_401k_match_fringe(parser, line_item, union)
    return unless payroll_deductions.exists?(deduction_type: '401k')

    match = parser.retirement_401k_rate(part: 'employer')
    return unless match && match[:rate]&.positive?

    line_item.employer_fringes.create!(fringe_type: '401k_match', rate: match[:rate], calculation_basis: 'base_rate',
                                       union_name: union.name, source: 'internal')
  end

  def save_tax_withholdings
    return unless payee.employee?

    line_item = payroll_line_item
    line_item.tax_withholdings.destroy_all
    @tax_breakdown.each do |tax|
      line_item.tax_withholdings.create!(
        jurisdiction: tax[:tax_id].start_with?('00-000-0000') ? 'FED' : tax[:tax_id].split('-')[0],
        tax_type: tax[:tax_type],
        amount: tax[:amount]
      )
    end
  end

  def calculate_and_save
    calculate_wages
    calculate_deductions
    calculate_taxes_and_net_pay
    calculate_employer_fringes
    persist_calculations
    save_tax_withholdings if @tax_breakdown
  end

  def calculate_wages
    if hours&.positive?
      hourly_rate = (base_rate / 40.0).round(2)
      self.gross_base = (hours * hourly_rate).round(2)
    else
      self.gross_base = base_rate
    end
    self.total_increments = payroll_increments.sum(:amount)
    self.total_allowances = payroll_allowances.sum(:amount)
    self.total_reimbursements = payroll_reimbursements.sum(:amount)
    self.total_salary_adjustments = payroll_salary_adjustments.sum(:amount)
    self.total_gross_wages = gross_base + total_increments + total_salary_adjustments
  end

  def calculate_deductions
    # Set flag to skip validation during recalculation
    @skip_deduction_validation = true

    # Trigger deduction amount recalculation with current gross wages
    payroll_deductions.where.not(deduction_type: %w[agent_fee manager_fee]).find_each(&:save!)

    # Clear flag after recalculation
    @skip_deduction_validation = false

    # Calculate union/pretax deductions first (needed for commission calculation)
    union_pretax = payroll_deductions.where(deduction_category: 'pre_tax')
                                     .where.not(deduction_type: %w[agent_fee manager_fee])
                                     .sum(:amount)
    self.union_pretax_deductions = union_pretax

    # Calculate agent/manager fees dynamically using current calculated values
    # Service handles earning_code logic internally
    engagement = payee.internal_payee_engagement
    representatives_total = if engagement
                              Representative.kept.where(representative_type: %w[agent manager], internal_payee_engagement: engagement)
                                            .sum do |rep|
                                              AgentManagerCommissionService.calculate_fee(
                                                self,
                                                rep,
                                                gross_wages: total_gross_wages,
                                                union_deductions: union_pretax
                                              )
                              end
                            else
                              0.0
                            end

    self.representatives_deductions = representatives_total
    self.total_pre_tax_deductions = union_pretax + representatives_deductions
    self.total_post_tax_deductions = payroll_deductions.where(deduction_category: 'post_tax').sum(:amount)

    per_diem = payroll_allowances.where(allowance_type: 'per_diem').sum(:amount)
    # Taxable income for CheckHQ excludes agent/manager fees (calculated after taxes)
    self.taxable_income = total_gross_wages - total_pre_tax_deductions + per_diem
  end

  def calculate_taxes_and_net_pay
    if external_api_tax_breakdown.present?
      employee_taxes = external_api_tax_breakdown.select { |tax| tax['payer'] == 'employee' }
      self.total_taxes = employee_taxes.sum { |tax| tax['amount'].to_f }
      @tax_breakdown = employee_taxes.map do |tax|
        {
          tax_type: tax['description'],
          tax_id: tax['tax'],
          amount: tax['amount'].to_f
        }
      end

      # Delete old CheckHQ employer fringes (flat_amount basis) before creating new ones
      # Keep internal fringes: greenroom_fee, health_fund
      payroll_line_item.employer_fringes.where(calculation_basis: 'flat_amount', source: 'checkhq').destroy_all

      # Create new employer fringes from CheckHQ company taxes
      company_taxes = external_api_tax_breakdown.select { |tax| tax['payer'] == 'company' }
      company_taxes.each do |tax|
        payroll_line_item.employer_fringes.create!(
          fringe_type: tax['description'],
          rate: tax['amount'].to_f,
          calculation_basis: 'flat_amount',
          source: 'checkhq'
        )
      end
    else
      self.total_taxes = 0.0
      @tax_breakdown = []
    end
    child_trust = PayrollCalculationService.calculate_child_trust_deduction(self)

    # Agent/manager fees already calculated in calculate_deductions
    # Final net pay = gross wages + allowances + reimbursements - all deductions - taxes - child trust
    self.net_pay = total_gross_wages + total_allowances + total_reimbursements -
                   union_pretax_deductions - representatives_deductions - total_taxes - child_trust
  end

  def calculate_employer_fringes
    fringes = employer_fringes.group(:fringe_type).sum(:calculated_amount)
    self.total_employer_fringes = fringes.values.sum
    self.health_fund_contribution = fringes['health_fund'] || 0
    self.pension_contribution = fringes['pension'] || 0
    self.match_401k_contribution = fringes['401k_match'] || 0
    self.fica_match_contribution = fringes['fica_match'] || 0
    self.medicare_match_contribution = fringes['medicare_match'] || 0
  end

  def persist_calculations
    update_columns(
      gross_base: gross_base, total_increments: total_increments, total_allowances: total_allowances,
      total_reimbursements: total_reimbursements, total_salary_adjustments: total_salary_adjustments,
      total_gross_wages: total_gross_wages, union_pretax_deductions: union_pretax_deductions,
      representatives_deductions: representatives_deductions, total_pre_tax_deductions: total_pre_tax_deductions,
      total_post_tax_deductions: total_post_tax_deductions, taxable_income: taxable_income,
      total_taxes: total_taxes, net_pay: net_pay, total_employer_fringes: total_employer_fringes,
      health_fund_contribution: health_fund_contribution, pension_contribution: pension_contribution,
      match_401k_contribution: match_401k_contribution, fica_match_contribution: fica_match_contribution,
      medicare_match_contribution: medicare_match_contribution
    )
  end

  def ensure_positive_net_pay
    return unless net_pay

    errors.add(:net_pay, 'cannot be negative') if net_pay.negative?
  end

  def calculate_commission_deductions
    commission_deductions = payroll_deductions.where(deduction_type: %w[agent_fee manager_fee])
    total_commission_percentage = commission_deductions.sum(:rate)
    return 0 if total_commission_percentage <= 0

    if total_commission_percentage > 100
      errors.add(:base, "Total agent/manager commission (#{total_commission_percentage}%) cannot exceed 100%")
      return 0
    end

    # Calculate commission from available amount
    available_for_commissions = total_gross_wages - union_pretax_deductions
    commission_amount = AgentManagerCommissionService.calculate_fee(self, total_commission_percentage)
    commission_amount = [commission_amount, available_for_commissions].min

    # Distribute proportionally
    commission_deductions.each do |deduction|
      proportion = deduction.rate / total_commission_percentage
      new_amount = (commission_amount * proportion).round(2)
      deduction.update_column(:amount, new_amount)
    end

    commission_amount
  end

  def validate_total_deductions
    return unless total_gross_wages&.positive?

    return unless union_pretax_deductions > total_gross_wages

    errors.add(:base, "Union/pretax deductions ($#{union_pretax_deductions}) exceed gross wages ($#{total_gross_wages})")
  end

  def hours_within_frequency_limit
    return unless hours && payroll_run

    max_hours = payroll_run.max_hours_for_frequency
    errors.add(:hours, "cannot exceed #{max_hours} for #{payroll_run.frequency} payroll") if hours > max_hours
  end

  def clear_line_item_reference
    update_column(:payroll_line_item_id, nil) if payroll_line_item_id
  end

  def clear_foreign_key_references
    # Clear self reference first
    update_column(:payroll_line_item_id, nil) if payroll_line_item_id

    # Get line item IDs before clearing associations
    line_item_ids = payroll_line_items.ids
    return if line_item_ids.empty?

    # Delete PayrollUnionLineItem records first (NOT NULL constraint)
    PayrollUnionLineItem.where(payroll_line_item_id: line_item_ids).delete_all

    # Clear all third party references in the payroll run
    payroll_run.payroll_third_parties.update_all(payroll_line_item_id: nil)

    # Clear references from all related tables that have payroll_line_item_id foreign key
    PayrollDeduction.where(payroll_line_item_id: line_item_ids).update_all(payroll_line_item_id: nil)
    PayrollIncrement.where(payroll_line_item_id: line_item_ids).update_all(payroll_line_item_id: nil)
    PayrollSalaryAdjustment.where(payroll_line_item_id: line_item_ids).update_all(payroll_line_item_id: nil)
    PayrollAllowance.where(payroll_line_item_id: line_item_ids).update_all(payroll_line_item_id: nil)
    PayrollReimbursement.where(payroll_line_item_id: line_item_ids).update_all(payroll_line_item_id: nil)
    TaxWithholding.where(payroll_line_item_id: line_item_ids).update_all(payroll_line_item_id: nil)
    EmployerFringe.where(payroll_line_item_id: line_item_ids).update_all(payroll_line_item_id: nil)

    # Clear references from tables that may exist
    FringeCost.where(payroll_line_item_id: line_item_ids).delete_all if defined?(FringeCost)
    PaymentSplit.where(payroll_line_item_id: line_item_ids).delete_all if defined?(PaymentSplit)
  rescue StandardError => e
    Rails.logger.error "Failed to clear foreign key references: #{e.message}"
    throw :abort
  end

  def cleanup_associated_third_parties
    # Store CheckHQ IDs for async deletion
    @checkhq_deletion_data = {
      payroll_run_ext_id: payroll_run.ext_api_id,
      employee_ext_id: payroll_line_item&.ext_api_id,
      employee_type: payee.loanout? ? 'loanout' : 'employee',
      third_party_ext_ids: []
    }

    # Collect third party data
    third_party_data = payroll_employee_third_party_associations.includes(:payroll_third_party).map do |association|
      third_party = association.payroll_third_party
      ext_id = third_party.payroll_line_items.first&.ext_api_id
      @checkhq_deletion_data[:third_party_ext_ids] << ext_id if ext_id.present? && third_party.third_party_type != 'child_trust'

      {
        third_party_id: third_party.id,
        association_type: association.association_type
      }
    end

    # Process database cleanup only
    third_party_data.each do |data|
      third_party = PayrollThirdParty.find_by(id: data[:third_party_id])
      next unless third_party

      case data[:association_type]
      when 'agent_commission', 'manager_commission'
        remaining_associations = third_party.payroll_employee_third_party_associations.where.not(payroll_employee_id: id)
        if remaining_associations.exists?
          AgentManagerCommissionService.new(third_party).recalculate_commission
        else
          delete_third_party_from_database(third_party)
        end
      when 'child_trust'
        delete_third_party_from_database(third_party)
      end
    end
  rescue StandardError => e
    Rails.logger.error "Failed to cleanup third parties: #{e.message}"
    throw :abort
  end

  def queue_checkhq_deletion
    return unless @checkhq_deletion_data
    return if @checkhq_deletion_data[:payroll_run_ext_id].blank?

    CheckHqDeletionJob.perform_later(@checkhq_deletion_data)
  end

  def delete_third_party_from_database(third_party)
    # Clear foreign key references
    third_party.update_column(:payroll_line_item_id, nil) if third_party.payroll_line_item_id

    # Clear line item ext_api_id references
    third_party.payroll_line_items.each do |line_item|
      line_item.update_column(:ext_api_id, nil) if line_item.ext_api_id
    end

    # Destroy third party (will cascade to line items)
    third_party.destroy
  end

  def should_reset_union_summary?
    return false unless payroll_run&.status == 'draft'
    return false unless payroll_run&.company&.has_union_config?
    return false unless payee&.payee_type&.in?(%w[employee loanout])

    # Check if any union line items exist for this payroll run
    PayrollUnionLineItem.exists?(payroll_run_id: payroll_run_id)
  end

  def reset_union_summary_status
    return unless payroll_run&.status == 'draft'
    return unless payroll_run&.company&.has_union_config?

    # Reset status for all union line items in this payroll run
    PayrollUnionLineItem.where(payroll_run_id: payroll_run_id)
                        .where.not("union_data::text = '{}' OR union_data IS NULL")
                        .find_each do |union_line_item|
                          data = union_line_item.union_data.dup
                          data['status'] = 'pending' if data['status'] == 'submitted'
                          union_line_item.update_column(:union_data, data)
    end
  end

  def update_association_percentages
    return unless selected_pay_rate

    engagement = payee.internal_payee_engagement
    return unless engagement

    payroll_employee_third_party_associations.each do |association|
      next unless association.association_type.in?(%w[agent_commission manager_commission])

      rep = Representative.find_by(
        payee_id: association.payroll_third_party.payee_id,
        representative_type: association.association_type.gsub('_commission', ''),
        internal_payee_engagement: engagement
      )
      next unless rep

      new_percentage = AgentManagerCommissionService.percentage_for_earning_code(rep, selected_pay_rate.earning_code)
      association.update_column(:percentage, new_percentage) if association.percentage != new_percentage
    end
  end
end
