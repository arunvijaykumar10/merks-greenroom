class PayrollLineItem < ApplicationRecord
  include Discard::Model

  CALCULATION_CONTEXTS = %w[current_period catch_up].freeze

  belongs_to :payrollable, polymorphic: true

  validates :category, presence: true
  validate :validate_line_item_data_format, if: -> { line_item_data.present? }

  scope :by_category, ->(category) { where(category: category) }
  scope :employees, -> { where(payrollable_type: 'PayrollEmployee') }
  scope :third_parties, -> { where(payrollable_type: 'PayrollThirdParty') }
  scope :one_time_payees, -> { where(payrollable_type: 'PayrollOneTimePayee') }
  scope :current_period, lambda {
    joins("JOIN payroll_employees ON payroll_line_items.payrollable_type = 'PayrollEmployee' AND payroll_line_items.payrollable_id = payroll_employees.id")
      .where("payroll_employees.calculation_context = 'current_period'")
  }
  scope :catch_up, lambda {
    joins("JOIN payroll_employees ON payroll_line_items.payrollable_type = 'PayrollEmployee' AND payroll_line_items.payrollable_id = payroll_employees.id")
      .where("payroll_employees.calculation_context = 'catch_up'")
  }

  before_validation :set_category_from_payrollable
  before_destroy :clear_union_line_item_references
  after_save :reset_union_summary_on_change, if: :should_reset_union_summary?

  delegate :payroll_run, to: :payrollable

  def recalculate!
    payrollable.recalculate! if payrollable.respond_to?(:recalculate!)
    update_payroll_summary
  end

  # Delegate common fields to payrollable for backward compatibility
  delegate :base_rate, :rate_type, :selected_pay_rate_id, :payee, :net_pay, :base_units, :gross_base, to: :payrollable,
                                                                                                      allow_nil: true
  delegate :payroll_increments, :payroll_deductions, :payroll_allowances, :payroll_reimbursements, to: :payrollable,
                                                                                                   allow_nil: true
  delegate :calculation_context, to: :payrollable, allow_nil: true

  def catch_up?
    calculation_context == 'catch_up'
  end

  def current_period?
    calculation_context == 'current_period'
  end

  # Associations for line item - need dependent: :destroy to satisfy FK constraints
  has_many :tax_withholdings, dependent: :destroy
  has_many :employer_fringes, dependent: :destroy
  has_many :payroll_reimbursements, dependent: :destroy
  has_many :payroll_allowances, dependent: :destroy
  has_many :payroll_salary_adjustments, dependent: :destroy
  has_many :payroll_deductions, dependent: :destroy
  has_many :payroll_increments, dependent: :destroy
  has_many :fringe_costs, dependent: :destroy
  has_many :payment_splits, dependent: :destroy
  has_many :payroll_union_line_items, dependent: :destroy

  def populate_line_item_data!
    case payrollable
    when PayrollEmployee
      populate_employee_data!
    when PayrollThirdParty
      populate_third_party_data!
    when PayrollOneTimePayee
      populate_one_time_payee_data!
    else
      raise ArgumentError, "Unsupported payrollable type: #{payrollable.class}"
    end
  end

  private

  def update_payroll_summary
    PayrollSummary.generate_for_payroll_run(payroll_run)
  end

  def build_taxes_data
    return { total: 0.0, breakdowns: [] } unless payrollable.is_a?(PayrollEmployee)

    tax_breakdown = payrollable.external_api_tax_breakdown || []
    employee_taxes = tax_breakdown.select { |tax| tax['payer'] == 'employee' }.map do |tax|
      {
        category: tax['description'],
        jurisdiction: tax['tax'],
        amount: tax['amount'].to_f
      }
    end

    {
      total: employee_taxes.sum { |t| t[:amount] },
      breakdowns: employee_taxes
    }
  end

  def build_employer_fringe_data
    fringes = employer_fringes.map do |fringe|
      category = case fringe.fringe_type
                 when 'fica_match'
                   'Fica'
                 when 'medicare_match'
                   'Medicare'
                 when 'greenroom_fee'
                   'Greenroom fee'
                 when 'Employer Social Security Tax'
                   'Social Security Tax'
                 when 'Employer Medicare Tax'
                   'Medicare'
                 when 'health_fund'
                   fringe.union_name ? "#{get_union_code(fringe.union_name)}-Health" : 'Health fund'
                 when 'pension'
                   fringe.union_name ? "#{get_union_code(fringe.union_name)}-Pension" : 'Pension'
                 when '401k_match'
                   fringe.union_name ? "#{get_union_code(fringe.union_name)}-401k" : '401k match'
                 else
                   fringe.fringe_type
                 end

      {
        category: category,
        rate: fringe.rate,
        amount: fringe.calculated_amount,
        calculation_basis: fringe.calculation_basis,
        source: fringe.source,
        union_name: fringe.union_name
      }
    end

    {
      total: fringes.sum { |f| f[:amount] },
      breakdowns: fringes
    }
  end

  def get_union_code(union_name)
    union = Union.find_by(name: union_name)
    union&.code || union_name
  end

  def populate_employee_data!
    validate_pay_rate!

    # Reload payrollable to get fresh calculated values
    payrollable.reload if payrollable.is_a?(PayrollEmployee)

    payrollable.payee.internal_payee_engagement
    payee_data = extract_payee_data
    data = build_employee_data_hash(payee_data)
    update_column(:line_item_data, data)
  end

  def populate_third_party_data!
    # Validate amount for contractors and vendors
    if %w[contractor vendor].include?(payrollable.third_party_type) &&
       (payrollable.amount.nil? || payrollable.amount <= 0)
      raise ArgumentError,
            "Amount must be greater than 0 for #{payrollable.third_party_type}: #{payrollable.payee.full_name}"
    end

    payee = payrollable.payee
    profile = payee.payable_type == 'CompanyMember' ? payee.payable&.profile : nil
    business_profile = payee.payable_type == 'BusinessProfile' ? payee.payable : nil
    external_member = payee.payable_type == 'ExternalCompanyMember' ? payee.payable : nil

    # Get company name and fein from different payable types
    company_name, fein = case payee.payable_type
                         when 'BusinessProfile'
                           [business_profile&.company_name, business_profile&.fein]
                         when 'ExternalCompanyMember'
                           ext_business = external_member&.business_profile
                           [ext_business&.company_name, ext_business&.fein]
                         else
                           ['', nil]
                         end

    # Calculate net pay: amount + reimbursements for contractors/vendors
    additions_data = build_third_party_additions_data
    base_amount = payrollable.amount || 0.0
    net_pay_amount = base_amount + additions_data[:total]

    data = {
      id: id,
      payee_id: payee.id,
      first_name: profile&.first_name || '',
      last_name: profile&.last_name || '',
      full_name: payee.full_name,
      company_name: company_name || '',
      payee_type: payee.payee_type,
      third_party_type: payrollable.third_party_type,
      purpose: payrollable.purpose,
      amount: base_amount,
      percentage: payrollable.percentage || 0.0,
      additions: additions_data,
      ssn: profile&.ssn,
      fein: fein,
      taxes: { total: 0.0, breakdowns: [] },
      net_pay: net_pay_amount,
      employer_fringe: build_employer_fringe_data
    }

    update_column(:line_item_data, data)
  end

  def populate_one_time_payee_data!
    # PayrollOneTimePayee doesn't have a payee association, it has its own fields
    one_time_payee = payrollable

    data = {
      id: id,
      payee_id: nil,
      first_name: '',
      last_name: '',
      full_name: one_time_payee.company_name || '',
      company_name: one_time_payee.company_name || '',
      payee_type: 'one_time_payee',
      one_time_payee_type: 'one_time_bill',
      description: one_time_payee.cost_code || '',
      amount: one_time_payee.amount || 0.0,
      additions: build_one_time_payee_additions_data,
      taxes: { total: 0.0, breakdowns: [] },
      net_pay: one_time_payee.amount || 0.0,
      employer_fringe: build_employer_fringe_data
    }

    update_column(:line_item_data, data)
  end

  def set_category_from_payrollable
    return if payrollable.nil?

    case payrollable
    when PayrollEmployee
      payee = payrollable.payee
      engagement = payee.internal_payee_engagement
      union_name = engagement&.payee_union_config&.union_association&.name

      self.category = payee.payee_type
      self.subcategory = union_name ? 'union' : 'non-union'
    when PayrollThirdParty
      self.category = payrollable.third_party_type.titleize
      self.subcategory = ''
    when PayrollOneTimePayee
      self.category = 'one-time bills'
      self.subcategory = ''
    else
      raise ArgumentError, "Unknown payrollable type: #{payrollable.class}"
    end
  end

  def calculate_gross_salary
    payrollable.total_gross_wages
  end

  def build_wages_data
    salary_adjustments_breakdown = payrollable.payroll_salary_adjustments.map do |adj|
      {
        category: adj.salary_adjustment_category&.name || 'Adjustment',
        rate: adj.rate,
        units: adj.units,
        amount: adj.amount,
        cost_code: adj.cost_code,
        class_code: adj.class_code
      }
    end

    increments_breakdown = payrollable.payroll_increments.map do |inc|
      {
        category: inc.increment_type,
        description: inc.description,
        rate: inc.rate,
        units: inc.units,
        amount: inc.amount,
        cost_code: inc.cost_code,
        class_code: inc.class_code
      }
    end
    rate = payrollable.selected_pay_rate

    {
      total: payrollable.total_gross_wages,
      salary: {
        category: rate.earning_code,
        amount: payrollable.gross_base,
        cost_code: rate.cost_code || nil
      },
      salary_adjustments: {
        total: payrollable.total_salary_adjustments,
        breakdowns: salary_adjustments_breakdown
      },
      increments: {
        total: payrollable.total_increments,
        breakdowns: increments_breakdown
      }
    }
  end

  def build_deductions_data
    return { total: 0.0, breakdowns: [] } unless payrollable.is_a?(PayrollEmployee)

    union_code = payrollable.payee.internal_payee_engagement
                            &.payee_union_config&.union_association&.code

    # Regular deductions from payroll_deductions table
    regular_deductions = payrollable.payroll_deductions.where.not(deduction_type: %w[agent_fee manager_fee]).map do |ded|
      {
        category: prefix_deduction_with_union(ded.deduction_type, union_code),
        rate: ded.rate,
        amount: ded.amount
      }
    end

    # Add representative deductions (calculated dynamically)
    representative_deductions = build_representative_deductions_data

    all_deductions = regular_deductions + representative_deductions

    {
      total: payrollable.total_pre_tax_deductions,
      breakdowns: all_deductions
    }
  end

  def build_representative_deductions_data
    return [] unless payrollable.is_a?(PayrollEmployee)

    engagement = payrollable.payee.internal_payee_engagement
    return [] unless engagement

    Representative.kept.where(representative_type: %w[agent manager], internal_payee_engagement: engagement)
                  .filter_map do |rep|
                    amount = AgentManagerCommissionService.calculate_fee(payrollable, rep)
                    next unless amount.positive?

                    percentage = AgentManagerCommissionService.percentage_for_earning_code(rep, payrollable.selected_pay_rate&.earning_code)
                    {
                      category: "#{rep.representative_type.titleize} Fee",
                      rate: percentage,
                      amount: amount
                    }
    end
  end

  def build_additions_data
    allowances = payrollable.payroll_allowances.map do |all|
      {
        category: all.allowance_type.titleize,
        amount: all.amount,
        cost_code: all.cost_code
      }
    end

    reimbursements = payrollable.payroll_reimbursements.map do |reimb|
      {
        category: reimb.reimbursement_type.titleize,
        amount: reimb.amount,
        cost_code: reimb.cost_code
      }
    end

    all_additions = allowances + reimbursements

    {
      total: payrollable.total_allowances + payrollable.total_reimbursements,
      breakdowns: all_additions
    }
  end

  def build_third_party_additions_data
    reimbursements = PayrollReimbursement.where(reimbursable: payrollable).map do |reimb|
      {
        category: reimb.reimbursement_type.titleize,
        amount: reimb.amount,
        cost_code: reimb.cost_code
      }
    end

    {
      total: reimbursements.sum { |r| r[:amount] },
      breakdowns: reimbursements
    }
  end

  def build_one_time_payee_additions_data
    reimbursements = PayrollReimbursement.where(reimbursable: payrollable).map do |reimb|
      {
        category: "#{reimb.reimbursement_type} (One-time)",
        amount: reimb.amount,
        cost_code: reimb.cost_code
      }
    end

    {
      total: reimbursements.sum { |r| r[:amount] },
      breakdowns: reimbursements
    }
  end

  def prefix_deduction_with_union(deduction_type, union_code)
    return deduction_type unless union_code
    return deduction_type if deduction_type.include?('-')

    case deduction_type
    when '401k'
      "#{union_code}-401K"
    when 'dues'
      "#{union_code}-Dues"
    else
      deduction_type
    end
  end

  def build_employee_data_hash(payee_data)
    {
      id: id,
      payee_id: payee_data[:payee_id],
      first_name: payee_data[:first_name],
      last_name: payee_data[:last_name],
      full_name: payee_data[:full_name],
      company_name: payee_data[:company_name],
      ssn: payee_data[:ssn],
      fein: payee_data[:fein],
      payee_type: payee_data[:payee_type],
      department: payee_data[:union_name] || 'Non-Union',
      union_name: payee_data[:union_name],
      job_title: payee_data[:job_title],
      payment_method: payee_data[:payment_method],
      wages: build_wages_data,
      deductions: build_deductions_data,
      additions: build_additions_data,
      taxes: build_taxes_data,
      net_pay: payrollable.net_pay,
      employer_fringe: build_employer_fringe_data
    }
  end

  def extract_payee_data
    payee = payrollable.payee
    engagement = payee.internal_payee_engagement
    union_config = engagement&.payee_union_config

    personal_data = extract_personal_data(payee)
    business_data = extract_business_data(payee)
    {
      payee_id: payee.id,
      first_name: personal_data[:first_name],
      last_name: personal_data[:last_name],
      full_name: payee.payee_type == 'loanout' ? "#{personal_data[:first_name]} #{personal_data[:last_name]}".strip : payee.full_name,
      company_name: business_data[:company_name],
      ssn: personal_data[:ssn],
      fein: business_data[:fein],
      payee_type: payee.payee_type,
      union_name: union_config&.union_association&.name,
      job_title: union_config&.job_title&.name,
      payment_method: payee.payment_config.payment_method
    }
  end

  def extract_personal_data(payee)
    case payee.payable_type
    when 'CompanyMember'
      profile = payee.payable&.profile
      {
        first_name: profile&.first_name || '',
        last_name: profile&.last_name || '',
        ssn: profile&.ssn
      }
    when 'ExternalCompanyMember'
      user_profile = payee.payable&.user_profile
      {
        first_name: user_profile&.first_name || '',
        last_name: user_profile&.last_name || '',
        ssn: user_profile&.ssn
      }
    else
      { first_name: '', last_name: '', ssn: nil }
    end
  end

  def extract_business_data(payee)
    case payee.payable_type
    when 'BusinessProfile'
      business_profile = payee.payable
      {
        company_name: business_profile&.company_name || '',
        fein: business_profile&.fein
      }
    when 'ExternalCompanyMember'
      business_profile = payee.payable&.business_profile
      {
        company_name: business_profile&.company_name || '',
        fein: business_profile&.fein
      }
    else
      { company_name: nil, fein: nil }
    end
  end

  def validate_pay_rate!
    return unless payrollable.is_a?(PayrollEmployee)

    return unless payrollable.base_rate.nil? || payrollable.base_rate <= 0

    raise ArgumentError, "Base rate must be greater than 0 for employee: #{payrollable.payee.full_name}"
  end

  def validate_line_item_data_format
    nil unless line_item_data.is_a?(Hash)
    # Basic validation that line_item_data has expected structure
  end

  def should_reset_union_summary?
    return false unless payrollable.is_a?(PayrollEmployee)
    return false unless payroll_run&.status == 'draft'
    return false unless payroll_run&.company&.has_union_config?
    return false unless payrollable.payee&.payee_type&.in?(%w[employee loanout])
    return false unless saved_change_to_line_item_data?

    PayrollUnionLineItem.exists?(payroll_run_id: payroll_run.id)
  end

  def reset_union_summary_on_change
    PayrollUnionLineItem.where(payroll_run_id: payroll_run.id)
                        .where.not(union_data: {})
                        .find_each do |union_line_item|
                          data = union_line_item.union_data.dup
                          data['status'] = 'pending' if data['status'] == 'submitted'
                          union_line_item.update_column(:union_data, data)
    end
  end

  def clear_union_line_item_references
    PayrollUnionLineItem.where(payroll_line_item_id: id).delete_all
  rescue StandardError => e
    Rails.logger.error "Failed to delete deductions: #{e.message}"
    throw :abort
  end
end
