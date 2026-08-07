class PayrollLineItemsController < ApplicationController
  include PayrollLineItemFormatter
  include SecureParams
  include PayrollConstants

  INVALID_AMOUNT_CONDITION = 'amount <= 0'.freeze
  INVALID_AMOUNT_ERROR = 'Cannot populate data with invalid amounts. All amounts must be greater than 0.'.freeze
  COMPLETED_STATUSES = [PAYROLL_STATUSES[:paid], PAYROLL_STATUSES[:partially_paid]].freeze

  before_action :set_company
  before_action :set_payroll_run
  before_action :set_payroll_line_item, only: %i[show update destroy update_paid_status]

  def index
    authorize PayrollLineItem
    # Get all line items (employees, third parties, one-time payees)
    employee_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollEmployee',
      payrollable_id: @payroll_run.payroll_employees.ids
    )
    third_party_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollThirdParty',
      payrollable_id: @payroll_run.payroll_third_parties.ids
    )
    one_time_payee_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollOneTimePayee',
      payrollable_id: @payroll_run.payroll_one_time_payees.ids
    )

    @line_items = PayrollLineItem.where(
      id: (employee_line_items.ids + third_party_line_items.ids + one_time_payee_line_items.ids)
    ).includes(:payrollable)

    render json: {
      status: 'success',
      data: {
        line_items: @line_items.map { |item| format_detailed_line_item(item) }
      }
    }
  end

  def show
    authorize @line_item
    render json: {
      status: 'success',
      data: {
        line_item: format_detailed_line_item(@line_item)
      }
    }
  end

  def populate_data
    authorize PayrollLineItem

    # Prevent modifications if payroll run is completed
    if COMPLETED_STATUSES.include?(@payroll_run.status)
      render json: { error: 'Cannot modify line item data for completed payroll runs' }, status: :unprocessable_content
      return
    end

    # Build options based on parameters
    options = {}
    options[:payroll_employee] = true if params[:payroll_employee]
    options[:payroll_third_party] = true if params[:payroll_third_party]
    options[:payroll_one_time_payee] = true if params[:payroll_one_time_payee]
    if options.empty?
      render json: { error: 'Must specify payroll_employee, payroll_third_party, or payroll_one_time_payee parameter' },
             status: :unprocessable_content
      return
    end

    # Validate before processing
    validation_error = validate_before_populate(options)
    if validation_error
      render json: validation_error, status: :unprocessable_content
      return
    end

    # Process synchronously
    PayrollBatchProcessJob.new.perform(@payroll_run.id, options)

    render json: {
      status: 'success',
      message: 'Line items populated successfully'
    }
  end

  def update_paid_status
    authorize @line_item, :update_paid_status?

    @line_item.update!(paid: params[:paid])
    update_payroll_run_status
    PayrollSummary.generate_for_payroll_run(@payroll_run)

    render json: {
      status: 'success',
      data: {
        line_item_id: @line_item.id,
        paid: @line_item.paid,
        payroll_run_status: @payroll_run.reload.status
      }
    }
  end

  def bulk_update_paid
    authorize PayrollLineItem, :update_paid_status?

    line_item_ids = params[:line_item_ids] || []
    @payroll_run.payroll_line_items.where(id: line_item_ids).update_all(paid: true)
    update_payroll_run_status
    PayrollSummary.generate_for_payroll_run(@payroll_run)

    render json: {
      status: 'success',
      data: {
        updated_count: line_item_ids.size,
        payroll_run_status: @payroll_run.reload.status
      }
    }
  end

  private

  def update_payroll_run_status
    total_line_items = @payroll_run.payroll_line_items.count
    paid_line_items = @payroll_run.payroll_line_items.where(paid: true).count

    if paid_line_items.zero?
      @payroll_run.update!(status: 'processing')
    elsif paid_line_items == total_line_items
      @payroll_run.update!(status: 'paid')
    else
      @payroll_run.update!(status: 'partially_paid')
    end
  end

  def validate_before_populate(options)
    if options[:payroll_employee]
      # Check if there's at least one employee by payee type
      payee_ids = @payroll_run.payroll_employees.pluck(:payee_id)
      employee_exists = Payee.where(id: payee_ids).exists?(payee_type: ['employee'])
      return { error: 'At least one employee is required for payroll processing' } unless employee_exists

      invalid_employees = @payroll_run.payroll_employees.where('base_rate <= 0')
      if invalid_employees.exists?
        error_messages = invalid_employees.includes(:payee).map do |emp|
          "#{emp.payee&.full_name || 'Unknown'} has invalid pay rate: #{emp.base_rate}"
        end
        return {
          error: 'Cannot populate data with invalid pay rates. All pay rates must be greater than 0.',
          details: error_messages
        }
      end
    end

    if options[:payroll_third_party]
      invalid_third_parties = @payroll_run.payroll_third_parties.where(INVALID_AMOUNT_CONDITION)
      if invalid_third_parties.exists?
        error_messages = invalid_third_parties.includes(:payee).map do |tp|
          "#{tp.payee&.full_name || 'Unknown'} has invalid amount: #{tp.amount}"
        end
        return {
          error: INVALID_AMOUNT_ERROR,
          details: error_messages
        }
      end
    end

    if options[:payroll_one_time_payee]
      invalid_one_time_payees = @payroll_run.payroll_one_time_payees.where(INVALID_AMOUNT_CONDITION)
      if invalid_one_time_payees.exists?
        error_messages = invalid_one_time_payees.map do |otp|
          "#{otp.company_name || 'Unknown'} has invalid amount: #{otp.amount}"
        end
        return {
          error: INVALID_AMOUNT_ERROR,
          details: error_messages
        }
      end
    end

    nil
  end

  def populate_synchronously(options)
    count = 0
    errors = []

    if options[:payroll_employee]
      employee_count, employee_errors = populate_employees
      count += employee_count
      errors.concat(employee_errors)
    end

    if options[:payroll_third_party]
      third_party_count, third_party_errors = populate_third_parties
      count += third_party_count
      errors.concat(third_party_errors)
    end

    if options[:payroll_one_time_payee]
      one_time_count, one_time_errors = populate_one_time_payees
      count += one_time_count
      errors.concat(one_time_errors)
    end

    [count, errors]
  end

  def populate_employees
    invalid_employees = @payroll_run.payroll_employees.where('base_rate <= 0')

    if invalid_employees.exists?
      error_messages = invalid_employees.includes(:payee).map do |emp|
        "#{emp.payee&.full_name || 'Unknown'} has invalid pay rate: #{emp.base_rate}"
      end
      render json: {
        error: 'Cannot populate data with invalid pay rates. All pay rates must be greater than 0.',
        details: error_messages
      }, status: :unprocessable_content
      return [0, []]
    end

    employee_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollEmployee',
      payrollable_id: @payroll_run.payroll_employees.ids
    )

    populate_line_items(employee_line_items)
  end

  def populate_third_parties
    invalid_third_parties = @payroll_run.payroll_third_parties.where(INVALID_AMOUNT_CONDITION)

    if invalid_third_parties.exists?
      error_messages = invalid_third_parties.includes(:payee).map do |tp|
        "#{tp.payee&.full_name || 'Unknown'} has invalid amount: #{tp.amount}"
      end
      render json: {
        error: INVALID_AMOUNT_ERROR,
        details: error_messages
      }, status: :unprocessable_content
      return [0, []]
    end

    third_party_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollThirdParty',
      payrollable_id: @payroll_run.payroll_third_parties.ids
    )

    populate_line_items(third_party_line_items)
  end

  def populate_one_time_payees
    invalid_one_time_payees = @payroll_run.payroll_one_time_payees.where(INVALID_AMOUNT_CONDITION)

    if invalid_one_time_payees.exists?
      error_messages = invalid_one_time_payees.map do |otp|
        "#{otp.company_name || 'Unknown'} has invalid amount: #{otp.amount}"
      end
      render json: {
        error: INVALID_AMOUNT_ERROR,
        details: error_messages
      }, status: :unprocessable_content
      return [0, []]
    end

    one_time_payee_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollOneTimePayee',
      payrollable_id: @payroll_run.payroll_one_time_payees.ids
    )

    populate_line_items(one_time_payee_line_items)
  end

  def populate_line_items(line_items)
    start_time = Time.current

    # Eager load all associations to prevent N+1 queries
    line_items = line_items.includes(
      payrollable: {
        payee: {
          internal_payee_engagement: %i[
            payee_pay_rates
            payee_adjustments
            payee_union_config
            payee_child_trust_config
          ]
        },
        payroll_allowances: [],
        payroll_reimbursements: [],
        payroll_deductions: [],
        payroll_increments: [],
        payroll_salary_adjustments: []
      },
      tax_withholdings: [],
      employer_fringes: []
    )

    count = 0
    errors = []

    line_items.find_each do |line_item|
      line_item.populate_line_item_data!
      line_item.save!
      count += 1
    rescue StandardError => e
      errors << "Failed to populate line item #{line_item.id}: #{e.message}"
    end

    duration = Time.current - start_time
    Rails.logger.info "Populated #{count} line items in #{duration.round(2)}s (avg: #{(duration / count).round(3)}s per item)"

    [count, errors]
  end

  def process_update_parameters
    if pay_breakdown_params_present?
      handle_pay_breakdown_params
    elsif legacy_pay_rate_params_present?
      handle_legacy_pay_rate_params
    elsif selected_pay_rate_param_present?
      handle_selected_pay_rate_param
    else
      line_item_params
    end
  end

  def pay_breakdown_params_present?
    params[:payroll_line_item]&.[](:pay_breakdown)&.present?
  end

  def legacy_pay_rate_params_present?
    params[:payroll_line_item]&.[](:pay_rate).present? && params[:payroll_line_item]&.[](:rate_type).present?
  end

  def selected_pay_rate_param_present?
    params[:payroll_line_item]&.[](:selected_pay_rate_id)&.present?
  end

  def handle_pay_breakdown_params
    pay_breakdown = params[:payroll_line_item][:pay_breakdown]

    if pay_breakdown[:pay_rate].present? && pay_breakdown[:rate_type].present?
      engagement = @line_item.payrollable.payee.internal_payee_engagement
      pay_rate = find_or_create_pay_rate_with_earning_code(engagement, pay_breakdown)
      calculated_rate = calculate_weekly_rate(pay_rate)

      line_item_params.except(:pay_breakdown).merge(
        base_rate: calculated_rate,
        rate_type: pay_rate.period,
        selected_pay_rate_id: pay_rate.id
      )
    else
      line_item_params.except(:pay_breakdown)
    end
  end

  def handle_legacy_pay_rate_params
    engagement = @line_item.payrollable.payee.internal_payee_engagement
    pay_rate = find_or_create_pay_rate(engagement)
    calculated_rate = calculate_weekly_rate(pay_rate)

    line_item_params.except(:pay_rate, :rate_type, :earning_code).merge(
      base_rate: calculated_rate,
      rate_type: pay_rate.period,
      selected_pay_rate_id: pay_rate.id
    )
  end

  def handle_selected_pay_rate_param
    pay_rate = @line_item.payrollable.payee.internal_payee_engagement.payee_pay_rates.find(params[:payroll_line_item][:selected_pay_rate_id])
    calculated_rate = calculate_weekly_rate(pay_rate)

    line_item_params.except(:pay_rate, :rate_type).merge(
      base_rate: calculated_rate,
      rate_type: pay_rate.period
    )
  end

  def find_or_create_pay_rate_with_earning_code(engagement, pay_breakdown)
    engagement.payee_pay_rates.find_or_create_by(
      amount: pay_breakdown[:pay_rate].to_f,
      period: pay_breakdown[:rate_type],
      earning_code: pay_breakdown[:earning_code],
      cost_code: pay_breakdown[:cost_code]
    )
  end

  def find_or_create_pay_rate(engagement)
    engagement.payee_pay_rates.find_or_create_by(
      amount: params[:payroll_line_item][:pay_rate].to_f,
      period: params[:payroll_line_item][:rate_type],
      earning_code: params[:payroll_line_item][:earning_code]
    )
  end

  def calculate_weekly_rate(pay_rate)
    case pay_rate.period
    when 'hourly'
      pay_rate.amount * 40
    when 'daily'
      pay_rate.amount * 7
    when 'weekly'
      pay_rate.amount
    when 'biweekly'
      pay_rate.amount / 2
    when 'monthly'
      pay_rate.amount / 4.333
    when 'yearly'
      pay_rate.amount / 52
    else
      pay_rate.amount
    end
  end

  def update_line_item_calculations
    # Force gross_base to match base_rate
    @line_item.payrollable.update_column(:gross_base, @line_item.payrollable.base_rate)
    @line_item.recalculate!
    @line_item.payrollable.reload
    @line_item.reload
  end

  def render_update_success
    render json: {
      status: 'success'
    }
  end

  def set_company
    company_id = validate_and_convert_id(:company_id)
    return unless company_id

    @company = policy_scope(Company).find(company_id)
  rescue ActiveRecord::RecordNotFound
    Rails.logger.error "Company not found: company_id=#{company_id}, user=#{Current.user_profile&.id}"
    render json: { error: 'Company not found' }, status: :not_found
  end

  def set_payroll_run
    payroll_run_id = validate_and_convert_id(:payroll_run_id)
    return unless payroll_run_id

    @payroll_run = @company.payroll_runs.find(payroll_run_id)
  rescue ActiveRecord::RecordNotFound
    Rails.logger.error "Payroll run not found: company_id=#{@company&.id}, payroll_run_id=#{payroll_run_id}"
    render json: { error: 'Payroll run not found' }, status: :not_found
  end

  def set_payroll_line_item
    id = validate_and_convert_id(:id)
    return unless id

    employee_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollEmployee',
      payrollable_id: @payroll_run.payroll_employees.ids
    )
    third_party_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollThirdParty',
      payrollable_id: @payroll_run.payroll_third_parties.ids
    )
    one_time_payee_line_items = PayrollLineItem.where(
      payrollable_type: 'PayrollOneTimePayee',
      payrollable_id: @payroll_run.payroll_one_time_payees.ids
    )

    @line_item = PayrollLineItem.where(
      id: (employee_line_items.ids + third_party_line_items.ids + one_time_payee_line_items.ids)
    ).find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Line item not found' }, status: :not_found
  end

  def get_checkhq_preview
    service = CheckHqPayrollService.new
    service.preview_payroll(@payroll_run.ext_api_id)
  rescue StandardError => e
    Rails.logger.error "Failed to get CheckHQ preview: #{e.message}"
    nil
  end

  def update_employee_taxes_from_checkhq(preview_data)
    return unless preview_data&.dig('items')

    preview_data['items'].each do |item|
      next unless item['employee']

      payee = @payroll_run.payroll_employees.joins(:payee)
                          .find_by(payees: { ext_api_id: item['employee'] })&.payee
      next unless payee&.employee?

      payroll_employee = @payroll_run.payroll_employees.find_by(payee: payee)
      next unless payroll_employee

      # Update tax calculations with CheckHQ data
      update_payroll_employee_taxes(payroll_employee, item['taxes'])
      payroll_employee.recalculate!
    end
  end

  def update_payroll_employee_taxes(payroll_employee, taxes_data)
    # Store CheckHQ tax data and recalculate
    payroll_employee.update!(external_api_tax_breakdown: taxes_data)
    payroll_employee.recalculate!
    payroll_employee.save!
  end

  def sync_all_line_items_with_checkhq
    Rails.logger.info "Starting batch CheckHQ sync for payroll run #{@payroll_run.id}"
    start_time = Time.current

    # Sync all line items in batch
    @payroll_run.payroll_line_items.includes(:payrollable).find_each do |line_item|
      line_item.sync_check_hq_payroll_item
    rescue StandardError => e
      Rails.logger.error "CheckHQ sync failed for line item #{line_item.id}: #{e.message}"
    end

    # Get preview and update taxes
    checkhq_preview = get_checkhq_preview
    update_employee_taxes_from_checkhq(checkhq_preview) if checkhq_preview

    # Reload employer_fringes and repopulate line_item_data with fresh values
    @payroll_run.payroll_line_items.includes(:payrollable, :employer_fringes).find_each do |line_item|
      line_item.employer_fringes.reload
      line_item.skip_checkhq_sync = true
      line_item.populate_line_item_data!
      line_item.skip_checkhq_sync = false
    rescue StandardError => e
      Rails.logger.error "Failed to repopulate line item #{line_item.id}: #{e.message}"
    end

    duration = Time.current - start_time
    Rails.logger.info "Completed CheckHQ sync in #{duration.round(2)}s"
  end
end
