class PayrollEmployeesController < ApplicationController
  include PayrollLineItemFormatter
  include BulkOperations
  include SecureParams
  include PayRateConversion

  before_action :set_company
  before_action :set_payroll_run
  before_action :set_payroll_employee, only: %i[show update destroy]

  def show
    authorize @payroll_employee
    line_item = @payroll_employee.payroll_line_item
    engagement = @payroll_employee.payee.internal_payee_engagement

    # Filter pay rates based on company union transition status
    pay_rates = if @company.union_transition_status == 'stable'
                  engagement&.payee_pay_rates&.kept&.active_records
                else
                  engagement&.payee_pay_rates&.kept&.where(effective_end_date: (@company.effective_start_date - 1.day).strftime('%Y-%m-%d'))
                end

    available_pay_rates = pay_rates&.map do |pay_rate|
      calculated_rate = case pay_rate.period
                        when 'hourly' then pay_rate.amount * 40
                        when 'daily' then pay_rate.amount * 7
                        when 'weekly' then pay_rate.amount
                        when 'biweekly' then pay_rate.amount / 2
                        when 'monthly' then pay_rate.amount / 4.333
                        when 'yearly' then pay_rate.amount / 52
                        else pay_rate.amount
                        end

      {
        id: pay_rate.id,
        amount: pay_rate.amount.to_s,
        period: pay_rate.period,
        hourly_rate: (pay_rate.amount / 40.0).round(2).to_s,
        calculated_rate: calculated_rate.to_s,
        converted_to_frequency: 'weekly',
        earning_code: pay_rate.earning_code,
        cost_code: pay_rate.cost_code,
        classification: pay_rate.classification
      }
    end || []

    response = line_item ? format_detailed_line_item(line_item) : nil
    response[:available_pay_rates] = available_pay_rates if response

    render json: {
      status: 'success',
      data: {
        line_item: response
      }
    }
  end

  def create
    authorize @payroll_run
    payee = @company.payees.find(params[:payroll_employee][:payee_id])

    unless payee.onboarding_complete?
      render json: { error: 'Payee must complete onboarding before being added to payroll' },
             status: :unprocessable_content
      return
    end

    # Check if payee already exists
    existing_employee = @payroll_run.payroll_employees.find_by(payee: payee)
    if existing_employee
      render json: { error: 'Payee already exists in this payroll run' }, status: :unprocessable_content
      return
    end

    engagement = payee.internal_payee_engagement
    pay_rate = engagement&.payee_pay_rates&.kept&.find_by(classification: 'default')

    @payroll_employee = @payroll_run.payroll_employees.build(
      payee: payee,
      rate_type: pay_rate&.period || 'weekly',
      base_rate: pay_rate&.amount || 0,
      base_units: 1.0,
      hours: @payroll_run.max_hours_for_frequency,
      selected_pay_rate_id: pay_rate&.id,
      calculation_context: 'current_period'
    )

    if @payroll_employee.save
      create_agents_and_managers_for_employee(@payroll_employee)
      render json: {
        status: 'success',
        data: { payroll_employee: @payroll_employee }
      }, status: :created
    else
      render json: { errors: @payroll_employee.errors }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Payee not found' }, status: :not_found
  end

  def update
    authorize @payroll_employee
    updated_params = process_update_parameters

    @payroll_employee.assign_attributes(updated_params)
    @payroll_employee.save(validate: false)

    # Clear stale tax data BEFORE recalculate when pay rate changes
    # This ensures recalculate! uses total_taxes=0 until populate_data syncs with CheckHQ
    if updated_params.key?(:selected_pay_rate_id) || updated_params.key?(:base_rate) || updated_params.key?(:hours)
      @payroll_employee.update_column(:external_api_tax_breakdown, nil)
    end

    @payroll_employee.recalculate!

    @payroll_employee.reload

    render json: {
      status: 'success',
      data: { payroll_employee: @payroll_employee }
    }
  end

  def destroy
    authorize @payroll_employee
    @payroll_employee.destroy
    head :no_content
  rescue StandardError => e
    render json: { error: "Failed to delete employee: #{e.message}" }, status: :unprocessable_content
  end

  def bulk
    authorize @payroll_run
    results = { created: [], updated: [], deleted: [], errors: [] }

    process_employee_creates(params[:create], results) if params[:create]
    process_employee_updates(params[:update], results) if params[:update]
    process_employee_deletes(params[:delete], results) if params[:delete]

    render_bulk_response(results)
  end

  def process_employee_creates(create_params, results)
    (create_params || []).each do |item_params|
      payee = @company.payees.find(item_params[:payee_id])

      unless payee.onboarding_complete?
        results[:errors] << "Payee #{payee.full_name} must complete onboarding before being added to payroll"
        next
      end

      engagement = payee.internal_payee_engagement
      pay_rate = engagement&.payee_pay_rates&.kept&.find_by(classification: 'default')

      employee = @payroll_run.payroll_employees.create!(
        payee: payee,
        base_rate: item_params[:base_rate] || pay_rate&.amount || 0,
        base_units: item_params[:base_units] || 1.0,
        rate_type: item_params[:rate_type] || pay_rate&.period || 'weekly',
        hours: item_params[:hours] || @payroll_run.max_hours_for_frequency,
        selected_pay_rate_id: item_params[:selected_pay_rate_id] || pay_rate&.id
      )
      create_agents_and_managers_for_employee(employee)
      results[:created] << { id: employee.id }
    rescue StandardError => e
      results[:errors] << e.message
    end
  end

  def process_employee_updates(update_params, results)
    (update_params || []).each do |item_params|
      # Handle both PayrollEmployee IDs and PayrollLineItem IDs
      employee = find_employee_by_id_or_line_item(item_params[:id])
      if employee
        employee.update!(item_params.except(:id))
        results[:updated] << { id: employee.id }
      else
        results[:errors] << "Employee not found with ID: #{item_params[:id]}"
      end
    rescue StandardError => e
      results[:errors] << e.message
    end
  end

  def process_employee_deletes(delete_params, results)
    (delete_params || []).each do |item_id|
      employee = @payroll_run.payroll_employees.find_by(id: item_id)
      if employee
        employee.destroy
        results[:deleted] << item_id
      else
        results[:errors] << "Employee not found with ID: #{item_id}"
      end
    rescue StandardError => e
      results[:errors] << e.message
    end
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = policy_scope(Company).find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Company not found' }, status: :not_found
  end

  def set_payroll_run
    id = validate_and_convert_id(:payroll_run_id)
    return unless id

    @payroll_run = @company.payroll_runs.find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Payroll run not found' }, status: :not_found
  end

  def set_payroll_employee
    id = validate_and_convert_id(:id)
    return unless id

    # Try to find by PayrollEmployee ID first
    @payroll_employee = @payroll_run.payroll_employees.find_by(id: id)

    # If not found, try to find by PayrollLineItem ID
    @payroll_employee = find_employee_by_id_or_line_item(id) if @payroll_employee.nil?

    return if @payroll_employee

    render json: { error: 'Employee not found' }, status: :not_found
  end

  def find_employee_by_id_or_line_item(id)
    # Find by PayrollLineItem ID only
    line_item = PayrollLineItem.find_by(id: id, payrollable_type: 'PayrollEmployee')
    return line_item.payrollable if line_item&.payrollable && line_item.payrollable.payroll_run_id == @payroll_run.id

    nil
  end

  def create_agents_and_managers_for_employee(employee)
    payee = employee.payee
    engagement = payee.internal_payee_engagement
    return unless engagement

    Representative.kept.where(representative_type: %w[agent manager], internal_payee_engagement: engagement).find_each do |rep|
      third_party = @payroll_run.payroll_third_parties
                                .find_or_create_by(payee: rep.payee, third_party_type: rep.representative_type) do |tp|
                                  tp.purpose = 'commission'
      end

      # Service handles earning_code → percentage logic
      percentage = AgentManagerCommissionService.percentage_for_earning_code(rep, employee.selected_pay_rate&.earning_code)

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

  def process_update_parameters
    if pay_breakdown_params_present?
      handle_pay_breakdown_params
    elsif legacy_pay_rate_params_present?
      handle_legacy_pay_rate_params
    elsif selected_pay_rate_param_present?
      handle_selected_pay_rate_param
    else
      payroll_employee_params
    end
  end

  def pay_breakdown_params_present?
    params[:payroll_employee]&.[](:pay_breakdown)&.present?
  end

  def legacy_pay_rate_params_present?
    params[:payroll_employee]&.[](:pay_rate).present? && params[:payroll_employee]&.[](:rate_type).present?
  end

  def selected_pay_rate_param_present?
    params[:payroll_employee]&.[](:selected_pay_rate_id)&.present?
  end

  def handle_pay_breakdown_params
    pay_breakdown = params[:payroll_employee][:pay_breakdown]
    if pay_breakdown[:pay_rate].present? && pay_breakdown[:rate_type].present?
      engagement = @payroll_employee.payee.internal_payee_engagement
      pay_rate = find_or_create_pay_rate_with_earning_code(engagement, pay_breakdown)
      converted_rate = PayRateConversion.convert_to_payroll_frequency(pay_rate.amount, pay_rate.period, @payroll_run.frequency)
      payroll_employee_params.except(:pay_breakdown).merge(
        base_rate: converted_rate,
        rate_type: pay_rate.period,
        selected_pay_rate_id: pay_rate.id
      )
    else
      payroll_employee_params.except(:pay_breakdown)
    end
  end

  def handle_legacy_pay_rate_params
    engagement = @payroll_employee.payee.internal_payee_engagement
    pay_rate = find_or_create_pay_rate(engagement)
    converted_rate = PayRateConversion.convert_to_payroll_frequency(pay_rate.amount, pay_rate.period, @payroll_run.frequency)
    payroll_employee_params.except(:pay_rate, :rate_type, :earning_code).merge(
      base_rate: converted_rate,
      rate_type: pay_rate.period,
      selected_pay_rate_id: pay_rate.id
    )
  end

  def handle_selected_pay_rate_param
    pay_rate = @payroll_employee.payee.internal_payee_engagement.payee_pay_rates.find(params[:payroll_employee][:selected_pay_rate_id])
    converted_rate = PayRateConversion.convert_to_payroll_frequency(pay_rate.amount, pay_rate.period, @payroll_run.frequency)
    payroll_employee_params.except(:pay_rate, :rate_type).merge(
      base_rate: converted_rate,
      rate_type: pay_rate.period,
      selected_pay_rate_id: pay_rate.id
    )
  end

  def find_or_create_pay_rate_with_earning_code(engagement, pay_breakdown)
    engagement.payee_pay_rates.find_or_create_by(
      amount: pay_breakdown[:pay_rate].to_f,
      period: pay_breakdown[:rate_type],
      earning_code: pay_breakdown[:earning_code]
    )
  end

  def create_associated_third_parties(employee)
    # Use the same logic as PayrollThirdPartiesController
    create_agents_and_managers_for_employee(employee)
    create_child_trust_for_employee(employee)
  end

  def create_child_trust_for_employee(employee)
    payee = employee.payee
    engagement = payee.internal_payee_engagement
    return unless engagement&.payee_child_trust_config

    config = engagement.payee_child_trust_config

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

  def find_or_create_pay_rate(engagement)
    engagement.payee_pay_rates.find_or_create_by(
      amount: params[:payroll_employee][:pay_rate].to_f,
      period: params[:payroll_employee][:rate_type],
      earning_code: params[:payroll_employee][:earning_code]
    )
  end

  def get_representative_percentage(representative, employee)
    AgentManagerCommissionService.percentage_for_earning_code(representative, employee.selected_pay_rate&.earning_code)
  end

  def payroll_employee_params
    return {} unless params[:payroll_employee]

    params.expect(payroll_employee: [:base_rate, :base_units, :calculation_context, :payee_id,
                                     :selected_pay_rate_id, :pay_rate, :rate_type, :earning_code, :hours, { pay_breakdown: %i[pay_rate rate_type earning_code] }])
  end
end
