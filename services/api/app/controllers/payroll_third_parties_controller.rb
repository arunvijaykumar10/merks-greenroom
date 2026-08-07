class PayrollThirdPartiesController < ApplicationController
  include SecureParams
  include Pagy::Backend
  include LogSanitization

  before_action :set_company
  before_action :set_payroll_run

  def index
    authorize PayrollRun

    # Update calculated amounts before returning data
    update_calculated_amounts

    # Apply search, pagination and sorting
    third_parties = build_third_parties_query
    third_parties = apply_search_filter(third_parties) if params[:search].present?
    third_parties = apply_filter(third_parties) if params[:filter].present?
    third_parties = apply_sorting(third_parties)

    limit_param = params[:limit]&.to_i&.clamp(1, 100) || 25
    page_param = params[:page]&.to_i || 1
    @pagy, paginated_third_parties = pagy(third_parties,
                                          limit: limit_param,
                                          page: page_param)

    # Group paginated results by type for efficient formatting
    grouped_third_parties = paginated_third_parties.group_by(&:third_party_type)

    render json: {
      status: 'success',
      data: {
        payroll_run: {
          id: @payroll_run.id,
          period_start: @payroll_run.period_start,
          period_end: @payroll_run.period_end,
          frequency: @payroll_run.frequency,
          payday: @payroll_run.pay_date
        },
        contractors: format_contractors_from_group(grouped_third_parties['contractor'] || []),
        vendors: format_vendors_from_group(grouped_third_parties['vendor'] || []),
        agents: format_agents_from_group(grouped_third_parties['agent'] || []),
        managers: format_managers_from_group(grouped_third_parties['manager'] || []),
        child_trusts: format_child_trusts_from_group(grouped_third_parties['child_trust'] || [])
      },
      pagination: {
        current_page: @pagy.page,
        total_pages: @pagy.pages,
        total: @pagy.count,
        limit: @pagy.limit,
        has_next: @pagy.next.present?,
        has_prev: @pagy.prev.present?,
        tab_counts: calculate_tab_counts
      }
    }
  rescue ActiveRecord::RecordInvalid => e
    render json: {
      status: 'error',
      message: 'Validation failed',
      errors: [e.message]
    }, status: :unprocessable_content
  rescue StandardError => e
    render json: {
      status: 'error',
      message: 'Operation failed',
      errors: [e.message]
    }, status: :internal_server_error
  end

  # TODO: Replace onboarding_complete to onboarded...
  def create
    authorize @payroll_run

    # Exclude payees already in this payroll run
    existing_payee_ids = @payroll_run.payroll_third_parties.pluck(:payee_id).uniq

    # For off-cycle payrolls, also exclude payees already paid in the same period
    if @payroll_run.payroll_type == 'off_cycle'
      paid_payee_ids = get_paid_payee_ids_for_third_parties
      existing_payee_ids = (existing_payee_ids + paid_payee_ids).uniq
    end

    contractors = @company.payees.kept.where(payee_type: 'contractor')
                          .where.not(id: existing_payee_ids)
                          .select(&:onboarding_complete?)
    vendors = @company.payees.kept.where(payee_type: 'vendor', is_rep: false)
                      .where.not(id: existing_payee_ids)
                      .select(&:onboarding_complete?)

    # Create contractor third parties
    contractors.each do |payee|
      @payroll_run.payroll_third_parties.find_or_create_by(payee: payee,
                                                           third_party_type: 'contractor') do |third_party|
        third_party.purpose = 'bill_payment'
      end
    end

    # Create vendor third parties
    vendors.each do |payee|
      @payroll_run.payroll_third_parties.find_or_create_by(payee: payee, third_party_type: 'vendor') do |third_party|
        third_party.purpose = 'services'
      end
    end

    # Create agents and managers with associations
    create_agents_and_managers_with_associations

    # Create child trusts with associations
    create_child_trusts_with_associations

    # Update calculated amounts before rendering
    update_calculated_amounts

    render json: {
      status: 'success',
      data: {
        contractors: format_contractors,
        vendors: format_vendors,
        agents: format_agents,
        managers: format_managers,
        child_trusts: format_child_trusts
      }
    }
  rescue StandardError => e
    render json: {
      status: 'error',
      message: 'Operation failed',
      errors: [e.message]
    }, status: :unprocessable_content
  end

  def update
    authorize @payroll_run

    id = validate_and_convert_id(:id)
    return unless id

    third_party = @payroll_run.payroll_third_parties.find(id)

    if third_party.update(third_party_params)
      render json: {
        status: 'success',
        message: 'Third party updated successfully',
        data: { third_party: third_party }
      }
    else
      Rails.logger.error "PayrollThirdParty update failed: #{third_party.errors.full_messages}"
      render json: {
        status: 'error',
        errors: third_party.errors.full_messages
      }, status: :unprocessable_content
    end
  rescue StandardError => e
    Rails.logger.error "PayrollThirdParty update exception: #{e.message}"
    Rails.logger.error e.backtrace.join("\n")
    render json: {
      status: 'error',
      message: 'Update failed',
      errors: [e.message]
    }, status: :unprocessable_content
  end

  def add_third_party
    authorize @payroll_run

    payee_id = validate_and_convert_id(:payee_id)
    return unless payee_id

    payee = @company.payees.find(payee_id)
    third_party_type = params[:third_party_type]

    purpose = case third_party_type
              when 'vendor' then 'services'
              when 'contractor' then 'bill_payment'
              when 'agent', 'manager' then 'commission'
              when 'child_trust' then 'trust_distribution'
              else
                'services'
              end

    third_party = @payroll_run.payroll_third_parties.find_or_create_by(payee: payee,
                                                                       third_party_type: third_party_type) do |tp|
      tp.purpose = purpose
    end

    if third_party.persisted?
      render json: {
        status: 'success',
        message: 'Third party added successfully',
        data: { third_party: third_party }
      }
    else
      render json: {
        status: 'error',
        errors: third_party.errors.full_messages
      }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotFound
    render json: {
      status: 'error',
      message: 'Payee not found'
    }, status: :not_found
  end

  def destroy
    authorize @payroll_run

    id = validate_and_convert_id(:id)
    return unless id

    third_party = @payroll_run.payroll_third_parties.find(id)

    begin
      # Comprehensive cleanup before deletion
      cleanup_third_party_references(third_party)
      third_party.destroy

      render json: {
        status: 'success',
        message: 'Third party removed from payroll'
      }
    rescue ActiveRecord::InvalidForeignKey => e
      render json: {
        status: 'error',
        message: 'Cannot delete third party',
        errors: [e.message]
      }, status: :unprocessable_content
    rescue StandardError => e
      render json: {
        status: 'error',
        message: 'Failed to delete third party',
        errors: [e.message]
      }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotFound
    render json: {
      status: 'error',
      message: 'Third party not found'
    }, status: :not_found
  end

  def bulk
    authorize @payroll_run

    results = { created: [], updated: [], deleted: [], errors: [] }

    process_bulk_operations(params, results)

    render json: {
      status: 'success',
      message: 'Bulk operations completed',
      data: results
    }
  end

  def process_bulk_operations(params, results)
    process_bulk_creates(params[:create], results)
    process_bulk_updates(params[:update], results)
    process_bulk_deletes(params[:delete], results)
  end

  def process_bulk_creates(create_params, results)
    (create_params || []).each do |item_params|
      payee = @company.payees.find(item_params[:payee_id])
      third_party = @payroll_run.payroll_third_parties.find_or_create_by(payee: payee) do |tp|
        tp.third_party_type = payee.payee_type
        tp.purpose = default_purpose_for_type(payee.payee_type)
        tp.amount = item_params[:amount] if item_params[:amount]
      end

      # Update amount if third party already exists
      third_party.update!(amount: item_params[:amount]) if item_params[:amount] && third_party.persisted?

      results[:created] << { id: third_party.id, payee_id: payee.id }
    rescue StandardError => e
      results[:errors] << e.message
    end
  end

  def default_purpose_for_type(payee_type)
    case payee_type
    when 'vendor' then 'services'
    when 'contractor' then 'bill_payment'
    else
      'services'
    end
  end

  def process_bulk_updates(update_params, results)
    (update_params || []).each do |item_params|
      item_params = item_params.with_indifferent_access if item_params.respond_to?(:with_indifferent_access)
      third_party = @payroll_run.payroll_third_parties.find(item_params[:id])
      allowed_params = item_params.except(:id).permit(:amount, :percentage, :purpose, :notes)
      if third_party.update(allowed_params)
        results[:updated] << { id: third_party.id }
      else
        results[:errors] << third_party.errors.full_messages.join(', ')
      end
    rescue StandardError => e
      results[:errors] << e.message
    end
  end

  def process_bulk_deletes(delete_params, results)
    (delete_params || []).each do |item_id|
      third_party = @payroll_run.payroll_third_parties.find_by(id: item_id)
      if third_party
        # Comprehensive cleanup before deletion
        cleanup_third_party_references(third_party)
        third_party.destroy
        results[:deleted] << item_id
      else
        results[:errors] << "Third party not found with ID: #{item_id}"
      end
    rescue StandardError => e
      results[:errors] << e.message
    end
  end

  private

  def set_company
    company_id = validate_and_convert_id(:company_id)
    return unless company_id

    @company = policy_scope(Company).find(company_id)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Company not found' }, status: :not_found
  end

  def set_payroll_run
    payroll_run_id = validate_and_convert_id(:payroll_run_id)
    return unless payroll_run_id

    @payroll_run = @company.payroll_runs.find(payroll_run_id)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Payroll run not found' }, status: :not_found
  end

  def format_contractors_from_group(contractors)
    return [] if contractors.empty?

    format_third_party_group(contractors)
  end

  def format_vendors_from_group(vendors)
    return [] if vendors.empty?

    format_third_party_group(vendors)
  end

  def format_agents_from_group(agents)
    return [] if agents.empty?

    format_third_party_group(agents)
  end

  def format_managers_from_group(managers)
    return [] if managers.empty?

    format_third_party_group(managers)
  end

  def format_child_trusts_from_group(child_trusts)
    return [] if child_trusts.empty?

    format_third_party_group(child_trusts)
  end

  def format_third_party_group(third_parties)
    all_line_items = third_parties.flat_map do |third_party|
      if third_party.payroll_line_items.any?
        third_party.payroll_line_items.map { |li| format_line_item(li, third_party) }
      else
        [format_line_item_for_payee(third_party.payee, third_party)]
      end
    end

    [{ line_items: all_line_items }]
  end

  def format_contractors(third_parties = nil)
    format_third_party_type('contractor', third_parties)
  end

  def format_vendors(third_parties = nil)
    format_third_party_type('vendor', third_parties)
  end

  def format_third_party_type(type, third_parties = nil)
    existing_third_parties = if third_parties
                               # third_parties is already paginated array, filter by type
                               third_parties.select { |tp| tp.third_party_type == type }
                             else
                               @payroll_run.payroll_third_parties
                                           .where(third_party_type: type)
                                           .includes(:payee)
                             end

    return [] if existing_third_parties.empty?

    all_line_items = existing_third_parties.flat_map do |third_party|
      if third_party.payroll_line_items.any?
        third_party.payroll_line_items.map { |li| format_line_item(li, third_party) }
      else
        [format_line_item_for_payee(third_party.payee, third_party)]
      end
    end

    [{ line_items: all_line_items }]
  end

  def create_agents_and_managers_with_associations
    Representative.kept.joins(internal_payee_engagement: :payee)
                  .where(representative_type: %w[agent manager])
                  .where(payees: { payable_type: 'CompanyMember', payable_id: @company.company_members.ids })
                  .find_each do |rep|
                    # Find employees represented by this agent/manager in current payroll
                    represented_employees = @payroll_run.payroll_employees
                                                        .joins(:payee)
                                                        .where(payees: { id: rep.internal_payee_engagement.payee_id })

                    next unless represented_employees.exists?

                    # Create or find third party
                    third_party = @payroll_run.payroll_third_parties
                                              .find_or_create_by(payee: rep.payee, third_party_type: rep.representative_type) do |tp|
                                                tp.purpose = 'commission'
                    end

                    # Create associations for each represented employee
                    represented_employees.each do |employee|
                      # Determine percentage based on earning code
                      percentage = get_representative_percentage(rep, employee)

                      # Find or initialize to handle percentage updates
                      association = PayrollEmployeeThirdPartyAssociation.find_or_initialize_by(
                        payroll_employee: employee,
                        payroll_third_party: third_party
                      )
                      association.association_type = "#{rep.representative_type}_commission"
                      association.percentage = percentage
                      association.save!
                    end
    end
  end

  def create_child_trusts_with_associations
    PayeeChildTrustConfig.joins(internal_payee_engagement: :payee)
                         .where(payees: { payable_type: 'CompanyMember', payable_id: @company.company_members.ids })
                         .find_each do |config|
                           payee = config.internal_payee_engagement.payee
                           employee = @payroll_run.payroll_employees.find_by(payee: payee)

                           next unless employee

                           # Create child trust third party
                           third_party = @payroll_run.payroll_third_parties
                                                     .find_or_create_by(payee: payee, third_party_type: 'child_trust') do |tp|
                                                       tp.purpose = 'trust_distribution'
                           end

                           # Create association (use find_or_initialize_by to handle percentage updates)
                           association = PayrollEmployeeThirdPartyAssociation.find_or_initialize_by(
                             payroll_employee: employee,
                             payroll_third_party: third_party
                           )
                           association.association_type = 'child_trust'
                           association.percentage = config.trust_percentage
                           association.save!
    end
  end

  def cleanup_third_party_references(third_party)
    # Clear payroll_line_item_id reference first
    third_party.update_column(:payroll_line_item_id, nil) if third_party.payroll_line_item_id

    # Clear dependent records that reference payroll_line_items
    line_item_ids = third_party.payroll_line_items.ids
    return unless line_item_ids.any?

    FringeCost.where(payroll_line_item_id: line_item_ids).delete_all
    PaymentSplit.where(payroll_line_item_id: line_item_ids).delete_all
    TaxWithholding.where(payroll_line_item_id: line_item_ids).delete_all
    EmployerFringe.where(payroll_line_item_id: line_item_ids).delete_all
  end

  def format_agents(third_parties = nil)
    format_third_party_type('agent', third_parties)
  end

  def format_managers(third_parties = nil)
    format_third_party_type('manager', third_parties)
  end

  def format_child_trusts(third_parties = nil)
    format_third_party_type('child_trust', third_parties)
  end

  def calculate_payee_total(payee)
    third_party = @payroll_run.payroll_third_parties.find_by(payee: payee)
    third_party&.calculated_amount || 0
  end

  def calculate_representative_allocation(representative)
    # Calculate percentage allocation from employee's net pay (not representative's payee)
    employee_payee = representative.internal_payee_engagement.payee
    payroll_employee = @payroll_run.payroll_employees.find_by(payee: employee_payee)
    PayrollCalculationService.calculate_representative_fee(representative, payroll_employee)
  end

  def calculate_child_trust_allocation(child_trust_config)
    # Calculate percentage allocation from payee's base net pay (before child trust deduction)
    payee = child_trust_config.internal_payee_engagement.payee
    payroll_employee = @payroll_run.payroll_employees.find_by(payee: payee)
    return 0 unless payroll_employee

    PayrollCalculationService.calculate_child_trust_deduction(payroll_employee)
  end

  def format_reimbursements(payee)
    # Get the PayrollThirdParty record for this payee in this payroll run
    third_party = @payroll_run.payroll_third_parties.find_by(payee: payee)
    return [] unless third_party

    format_reimbursements_for_third_party(third_party)
  end

  def format_reimbursements_for_third_party(third_party)
    # Get reimbursements associated with the PayrollThirdParty
    reimbursements = PayrollReimbursement.where(reimbursable: third_party)

    # Update class_code for reimbursements that don't have it
    period_end = @payroll_run.period_end
    formatted_class_code = period_end ? "w/e #{period_end.strftime('%d/%m/%y')}" : nil

    reimbursements.each do |reimbursement|
      reimbursement.update_column(:class_code, formatted_class_code) if reimbursement.class_code.blank? && formatted_class_code
    end

    breakdown = reimbursements.map do |reimbursement|
      {
        id: reimbursement.id,
        name: reimbursement.reimbursement_type,
        description: reimbursement.description,
        amount: reimbursement.amount.to_s,
        cost_code: reimbursement.cost_code,
        class_code: reimbursement.class_code,
        document_url: reimbursement.document.attached? ? url_for(reimbursement.document) : nil
      }
    end

    total = reimbursements.sum(&:amount)

    {
      total: total,
      breakdown: breakdown
    }
  end

  def third_party_params
    params.expect(payroll_third_party: %i[amount percentage purpose notes])
  end

  def add_third_party_params
    params.permit(:payee_id, :third_party_type)
  end

  def format_line_item(item, third_party = nil)
    # Use provided third_party or get from item
    third_party ||= item.payrollable if item.payrollable.is_a?(PayrollThirdParty)

    if third_party
      calculated_amount = calculate_third_party_amount(third_party)
      {
        id: third_party.id,
        payroll_line_item_id: item.id,
        payee_id: third_party.payee&.id,
        name: third_party.payee&.full_name || third_party.payee&.payable&.company_name,
        type: third_party.third_party_type || third_party.payee&.payee_type,
        total_pay: calculated_amount,
        reimbursements: format_reimbursements_for_third_party(third_party),
        represented_employees: format_represented_employees(third_party),
        employer_fringe: format_employer_fringe_for_line_item(item)
      }

    else
      # Fallback for other types
      {
        id: item.id,
        payee_id: item.payee&.id,
        name: item.payee&.full_name,
        type: item.payee&.payee_type,
        total_pay: item.payrollable&.amount || 0,
        reimbursements: []
      }
    end
  end

  def format_line_item_for_payee(payee, third_party)
    {
      id: third_party.id,
      payroll_line_item_id: nil,
      payee_id: payee.id,
      name: payee.payable&.company_name || payee.full_name,
      type: third_party.third_party_type,
      total_pay: calculate_third_party_amount(third_party),
      reimbursements: format_reimbursements_for_third_party(third_party),
      represented_employees: format_represented_employees(third_party),
      employer_fringe: format_employer_fringe_for_payee(third_party)
    }
  end

  def update_calculated_amounts
    @payroll_run.payroll_third_parties.each do |third_party|
      # Update association percentages based on current earning codes
      if %w[agent manager].include?(third_party.third_party_type)
        update_association_percentages(third_party)
        # Use service for agent/manager commission calculation
        AgentManagerCommissionService.new(third_party).recalculate_commission
      elsif third_party.third_party_type == 'child_trust'
        # Calculate child trust from base net pay (before child trust deduction)
        total_child_trust = third_party.associated_employees.sum do |employee|
          PayrollCalculationService.calculate_child_trust_deduction(employee)
        end
        third_party.update_column(:amount, total_child_trust)
      end

      # Always recalculate employer fringes to ensure they use current amount
      third_party.payroll_line_items.each do |line_item|
        line_item.employer_fringes.each(&:save!)
      end
    end
  end

  def calculate_third_party_amount(third_party)
    third_party.amount || 0
  end

  def format_represented_employees(third_party)
    return [] unless %w[agent manager child_trust].include?(third_party.third_party_type)

    associations = third_party.payroll_employee_third_party_associations.includes(:payroll_employee)

    associations.map do |association|
      employee = association.payroll_employee
      payee = employee.payee

      commission_amount = if third_party.third_party_type == 'child_trust'
                            PayrollCalculationService.calculate_child_trust_deduction(employee)
                          else
                            calculate_commission_for_employee(employee, association.percentage)
                          end

      {
        employee_id: employee.id,
        payee_id: payee.id,
        name: payee.full_name,
        percentage: association.percentage,
        net_pay: employee.net_pay,
        commission_amount: commission_amount
      }
    end
  end

  def calculate_commission_for_employee(employee, percentage)
    AgentManagerCommissionService.calculate_fee(employee, percentage)
  end

  def get_representative_percentage(representative, employee)
    AgentManagerCommissionService.percentage_for_earning_code(representative, employee.selected_pay_rate&.earning_code)
  end

  def format_employer_fringe_for_line_item(line_item)
    fringes = line_item.employer_fringes.map do |fringe|
      {
        rate: fringe.rate.to_s,
        amount: fringe.calculated_amount.to_s,
        category: format_fringe_name(fringe.fringe_type),
        union_name: fringe.union_name,
        calculation_basis: fringe.calculation_basis
      }
    end
    {
      total: fringes.sum { |f| f[:amount].to_f }.to_s,
      breakdowns: fringes
    }
  end

  def format_employer_fringe_for_payee(third_party)
    line_item = third_party.payroll_line_items.first
    return { total: '0.0', breakdowns: [] } unless line_item

    format_employer_fringe_for_line_item(line_item)
  end

  def update_association_percentages(third_party)
    # Find the representative for this third party
    representative = Representative.find_by(payee: third_party.payee, representative_type: third_party.third_party_type)
    return unless representative

    # Update each association's percentage based on current earning code
    third_party.payroll_employee_third_party_associations.each do |association|
      new_percentage = get_representative_percentage(representative, association.payroll_employee)
      association.update_column(:percentage, new_percentage) if association.percentage != new_percentage
    end
  end

  def format_fringe_name(fringe_type)
    case fringe_type
    when 'fica_match' then 'Fica match'
    when 'medicare_match' then 'Medicare match'
    when 'greenroom_fee' then 'Greenroom fee'
    when 'health_fund' then 'Health fund'
    when 'pension' then 'Pension'
    when '401k_match' then '401k match'
    else
      fringe_type.humanize
    end
  end

  def get_paid_payee_ids_for_third_parties
    @company.payroll_runs
            .where(payroll_type: %w[regular off_cycle])
            .where(period_start: @payroll_run.period_start, period_end: @payroll_run.period_end)
            .where.not(id: @payroll_run.id)
            .joins(:payroll_third_parties)
            .pluck('payroll_third_parties.payee_id')
  end

  def build_third_parties_query
    @payroll_run.payroll_third_parties.includes(:payee)
  end

  def apply_search_filter(third_parties)
    return third_parties if params[:search].blank?

    sanitized_search = sanitize_search_term(params[:search])
    search_term = "%#{ActiveRecord::Base.sanitize_sql_like(sanitized_search)}%"

    # Search in payee names (both individual and business names)
    third_parties.joins(:payee)
                 .joins("LEFT JOIN company_members cm2 ON payees.payable_type = 'CompanyMember' AND payees.payable_id = cm2.id")
                 .joins("LEFT JOIN external_company_members ecm2 ON payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id = ecm2.id")
                 .joins('LEFT JOIN user_profiles up2 ON cm2.profile_id = up2.id')
                 .joins('LEFT JOIN business_profiles bp2 ON ecm2.business_profile_id = bp2.id')
                 .where(
                   "CONCAT(up2.first_name, ' ', up2.last_name) ILIKE ? OR bp2.company_name ILIKE ? OR payroll_third_parties.third_party_type ILIKE ?",
                   search_term, search_term, search_term
                 )
  end

  def apply_sorting(third_parties)
    return third_parties.order(created_at: :desc) if params[:sort_by].blank?

    sort_column = sanitize_sort_column(params[:sort_by])
    sort_direction = sanitize_sort_direction(params[:sort_direction])

    case sort_column
    when 'name'
      third_parties.joins(:payee)
                   .joins("LEFT JOIN company_members cm3 ON payees.payable_type = 'CompanyMember' AND payees.payable_id = cm3.id")
                   .joins("LEFT JOIN external_company_members ecm3 ON payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id = ecm3.id")
                   .joins('LEFT JOIN user_profiles up3 ON cm3.profile_id = up3.id')
                   .joins('LEFT JOIN business_profiles bp3 ON ecm3.business_profile_id = bp3.id')
                   .order(Arel.sql("COALESCE(CONCAT(up3.first_name, ' ', up3.last_name), bp3.company_name) #{ActiveRecord::Base.sanitize_sql_for_order(sort_direction)}"))
    when 'type'
      third_parties.order("payroll_third_parties.third_party_type #{ActiveRecord::Base.sanitize_sql_for_order(sort_direction)}")
    when 'amount'
      third_parties.order("payroll_third_parties.amount #{ActiveRecord::Base.sanitize_sql_for_order(sort_direction)}")
    else
      third_parties.order("payroll_third_parties.created_at #{ActiveRecord::Base.sanitize_sql_for_order(sort_direction)}")
    end
  end

  def apply_filter(third_parties)
    return third_parties if params[:filter].blank?

    filter_type = params[:filter].to_s.strip

    if filter_type == 'all'
      return third_parties
    end

    third_parties.where(third_party_type: filter_type)
  end

  def calculate_tab_counts
    # Get all third parties without pagination/filtering for accurate tab counts
    all_third_parties = @payroll_run.payroll_third_parties
    {
      all: all_third_parties.count,
      vendor: all_third_parties.where(third_party_type: 'vendor').count,
      contractor: all_third_parties.where(third_party_type: 'contractor').count,
      agent: all_third_parties.where(third_party_type: 'agent').count,
      manager: all_third_parties.where(third_party_type: 'manager').count,
      child_trust: all_third_parties.where(third_party_type: 'child_trust').count
    }
  end

  def sanitize_sort_column(column)
    %w[name type amount created_at].include?(column) ? column : 'created_at'
  end

  def sanitize_sort_direction(direction)
    %w[asc desc].include?(direction&.downcase) ? direction.downcase : 'desc'
  end

  def sanitize_search_term(term)
    return '' if term.blank?

    ERB::Util.html_escape(term.to_s.strip.first(50))
  end
end
