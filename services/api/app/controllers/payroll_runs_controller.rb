class PayrollRunsController < ApplicationController
  include SecureParams
  include PayrollLineItemFormatter
  include PayrollPerformance
  include PayRateConversion
  include PayrollConstants

  DATE_FORMAT = '%m/%d/%Y'.freeze
  CONTRACTOR_VENDOR_TYPES = [PAYEE_TYPES[:contractor], PAYEE_TYPES[:vendor]].freeze
  EMPLOYEE_LOANOUT_TYPES = [PAYEE_TYPES[:employee], PAYEE_TYPES[:loanout]].freeze
  COMPANY_MEMBER_JOIN = "LEFT JOIN company_members cm ON payees.payable_type = 'CompanyMember' AND payees.payable_id = cm.id".freeze
  USER_PROFILE_JOIN = 'LEFT JOIN user_profiles up ON cm.profile_id = up.id'.freeze

  before_action :set_company
  before_action :set_payroll_run,
                only: %i[show update destroy payees payroll_employees vendors_contractors add_vendors_contractors submit_for_approval
                         start_processing mark_as_paid mark_as_partially_paid correction_info add_missed_employees]
  skip_before_action :set_company, only: [:all_companies_payrolls]

  def index
    authorize PayrollRun
    @payroll_runs = @company.payroll_runs
                            .includes(:payroll_employees)
                            .order(created_at: :desc)
                            .limit(50)

    render json: @payroll_runs
  end

  def show
    authorize @payroll_run
    render json: @payroll_run
  end

  def status
    authorize @payroll_run
    render json: {
      status: @payroll_run.status,
      employees_count: @payroll_run.payroll_employees.count,
      third_parties_count: @payroll_run.payroll_third_parties.count,
      line_items_populated: @payroll_run.payroll_line_items.where.not(line_item_data: nil).count
    }
  end

  def new
    @payroll_run = PayrollRun.new(company: @company)
    authorize @payroll_run

    if @company&.payroll_config
      config = @company.payroll_config

      # Get previous week (Monday to Sunday)
      previous_monday = Date.current.beginning_of_week - 1.week
      week_ending = previous_monday + 6.days

      # Assign attributes first so paydate calculation works
      @payroll_run.assign_attributes(
        frequency: config.frequency,
        period_start: previous_monday,
        period_end: week_ending,
        payroll_config: config
      )

      # Payroll schedule: Monday start, Tuesday completion, Thursday processing
      schedule_day = Date.current.beginning_of_week # Current Monday
      completion_deadline = schedule_day + 1.day      # Tuesday
      processing_deadline = schedule_day + 3.days     # Thursday
      mailing_deadline = schedule_day + 4.days        # Friday
      payday = get_next_payday(config)

      @payroll_run.instance_variable_set(:@schedule_day, schedule_day)
      @payroll_run.instance_variable_set(:@payday, payday)
      @payroll_run.instance_variable_set(:@paying_week, previous_monday)
      @payroll_run.instance_variable_set(:@week_ending, week_ending)
      @payroll_run.instance_variable_set(:@completion_deadline, completion_deadline)
      @payroll_run.instance_variable_set(:@processing_deadline, processing_deadline)
      @payroll_run.instance_variable_set(:@mailing_deadline, mailing_deadline)

      unpaid_weeks = calculate_unpaid_weeks(config)
      paid_weeks = calculate_paid_weeks(config)
      @payroll_run.instance_variable_set(:@unpaid_weeks, unpaid_weeks)
      @payroll_run.instance_variable_set(:@paid_weeks, paid_weeks)
    end

    render :new
  end

  def create
    return render json: { error: 'Cannot create payroll during union transition' }, status: :unprocessable_content unless @company.can_create_payroll?

    setup_payroll_run
    authorize @payroll_run

    return render_validation_errors unless @payroll_run.save

    process_payroll_creation
  end

  # POST /payroll_runs/off_cycle
  def create_off_cycle
    authorize PayrollRun, :create?

    result = OffCyclePayrollService.create(
      company: @company,
      params: off_cycle_params
    )

    if result[:success]
      payroll_run = result[:payroll_run]

      # Optionally sync to CheckHQ
      if @company.ext_api_id.present?
        sync_off_cycle_to_checkhq(payroll_run)
      end

      render json: payroll_run, status: :created
    else
      render json: { errors: result[:errors] }, status: :unprocessable_content
    end
  end

  # GET /payroll_runs/off_cycle/available_periods
  def available_periods_for_off_cycle
    authorize PayrollRun, :create?

    periods = PayrollRun.available_periods_for_off_cycle(@company)

    periods_data = periods.map do |payroll|
      {
        id: payroll.id,
        period_start: payroll.period_start,
        period_end: payroll.period_end,
        status: payroll.status,
        display_text: "#{payroll.period_start.strftime('%b %d, %Y')} - #{payroll.period_end.strftime('%b %d, %Y')}",
        employees_count: payroll.payroll_employees.count
      }
    end

    render json: {
      status: 'success',
      data: {
        available_periods: periods_data,
        note: if company_has_retroactive_project?
                'All periods available (project started before company)'
              else
                'Only periods with paid payrolls available'
              end
      }
    }
  end

  # GET /payroll_runs/off_cycle/available_employees?period_start=2026-01-01&period_end=2026-01-15
  def available_employees_for_off_cycle
    authorize PayrollRun, :create?

    period_start = Date.parse(params[:period_start])
    period_end = Date.parse(params[:period_end])

    # Get employees already paid in this period
    already_paid_ids = @company.payroll_runs
                               .where(period_start: period_start, period_end: period_end)
                               .joins(:payroll_employees)
                               .pluck('payroll_employees.payee_id')
                               .uniq

    # Get eligible employees not yet paid in this period
    available_employees = @company.payees.kept
                                  .where(payee_type: PayrollRun::ELIGIBLE_PAYEE_TYPES)
                                  .where.not(id: already_paid_ids)
                                  .includes(internal_payee_engagement: :payee_pay_rates)
                                  .select(&:onboarding_complete?)

    employees_data = available_employees.map do |employee|
      engagement = employee.internal_payee_engagement
      {
        id: employee.id,
        name: employee.full_name,
        payee_type: employee.payee_type,
        department: engagement&.payee_union_config&.union_association&.name || 'General'
      }
    end

    render json: {
      status: 'success',
      data: {
        available_employees: employees_data,
        total_count: employees_data.count,
        already_paid_count: already_paid_ids.count
      }
    }
  end

  def update
    authorize @payroll_run
    if @payroll_run.update(payroll_run_params)
      render json: @payroll_run
    else
      render json: { errors: @payroll_run.errors }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @payroll_run

    # Clear payroll_line_item_id references first
    @payroll_run.payroll_employees.update_all(payroll_line_item_id: nil)
    @payroll_run.payroll_third_parties.update_all(payroll_line_item_id: nil) if @payroll_run.payroll_third_parties.column_names.include?('payroll_line_item_id')

    # Delete all records that reference payroll_line_items
    line_item_ids = @payroll_run.payroll_line_items.ids
    if line_item_ids.any?
      EmployerFringe.where(payroll_line_item_id: line_item_ids).delete_all
      PayrollDeduction.where(payroll_line_item_id: line_item_ids).delete_all
      TaxWithholding.where(payroll_line_item_id: line_item_ids).delete_all
      PayrollIncrement.where(payroll_line_item_id: line_item_ids).delete_all
      PayrollAllowance.where(payroll_line_item_id: line_item_ids).delete_all
      PayrollReimbursement.where(payroll_line_item_id: line_item_ids).delete_all
      PayrollSalaryAdjustment.where(payroll_line_item_id: line_item_ids).delete_all
      PayrollUnionLineItem.where(payroll_line_item_id: line_item_ids).delete_all
      FringeCost.where(payroll_line_item_id: line_item_ids).delete_all
      PaymentSplit.where(payroll_line_item_id: line_item_ids).delete_all
    end

    # Now safe to destroy everything
    @payroll_run.payroll_employees.destroy_all
    @payroll_run.payroll_third_parties.destroy_all
    @payroll_run.payroll_one_time_payees.destroy_all
    @payroll_run.payroll_line_items.destroy_all
    @payroll_run.destroy

    render json: {
      status: 'success',
      message: 'Payroll run deleted successfully'
    }
  end

  def payees
    authorize @payroll_run

    @payroll_employees = @payroll_run.payroll_employees
                                     .includes(
                                       :payroll_line_item,
                                       :payroll_increments,
                                       :payroll_deductions,
                                       :payroll_allowances,
                                       :payroll_reimbursements,
                                       payee: {
                                         internal_payee_engagement: %i[
                                           payee_pay_rates
                                           payee_adjustments
                                           payee_union_config
                                         ]
                                       }
                                     )

    @salary_adjustment_categories = cached_salary_adjustment_categories
    @system_fees = calculate_system_fees

    render json: {
      status: 'success',
      message: 'Payroll line items loaded',
      data: {
        payroll_run: {
          id: @payroll_run.id,
          period_start: @payroll_run.period_start,
          period_end: @payroll_run.period_end,
          frequency: @payroll_run.frequency,
          payday: @payroll_run.pay_date
        },
        line_items: @payroll_employees.map { |employee| format_line_item_data(employee.payroll_line_item) },
        salary_adjustment_categories: @salary_adjustment_categories.map do |category|
          { id: category.id, name: category.name, category_type: category.category_type }
        end,
        system_fees: @system_fees
      }
    }
  end

  def payroll_employees
    authorize @payroll_run

    page = params[:page]&.to_i || 1
    limit = params[:limit]&.to_i || 25
    search = params[:search]&.strip
    sort_by = params[:sort_by]&.strip
    sort_direction = params[:sort_direction]&.strip&.downcase

    # Sanitize sort parameters
    sort_direction = 'asc' unless %w[asc desc].include?(sort_direction)

    employees_query = @payroll_run.payroll_employees
                                  .includes(:payroll_line_item, :payroll_increments, :payroll_deductions,
                                            :payroll_allowances, :payroll_reimbursements,
                                            payee: { internal_payee_engagement: :payee_pay_rates })

    # Apply search filter at database level
    if search.present?
      employees_query = apply_payee_name_search(employees_query, search)
    end

    # Get total count before pagination
    total_count = employees_query.count

    # Apply sorting at database level (except for increments which requires calculation)
    if sort_by == 'increments'
      # For increments, we need to load and sort in memory as it requires calculation
      all_employees = employees_query.to_a
      all_employees = sort_employees_by_increment_total(all_employees, sort_direction)
      payroll_employees = all_employees.drop((page - 1) * limit).take(limit)
    else
      employees_query = apply_sorting(employees_query, sort_by, sort_direction)
      payroll_employees = employees_query.offset((page - 1) * limit).limit(limit)
    end

    line_items = payroll_employees.filter_map(&:payroll_line_item)

    formatted_items = line_items.map do |item|
      response = format_detailed_line_item(item)
      engagement = item.payee.internal_payee_engagement

      # Filter pay rates based on company union transition status
      pay_rates = if @company.union_transition_status == 'stable'
                    engagement&.payee_pay_rates&.kept&.active_records
                  else
                    engagement&.payee_pay_rates&.kept&.where(effective_end_date: (@company.effective_start_date - 1.day).strftime('%Y-%m-%d'))
                  end

      available_pay_rates = pay_rates&.map do |pay_rate|
        converted_rate = PayRateConversion.convert_to_payroll_frequency(pay_rate.amount, pay_rate.period, @payroll_run.frequency)
        {
          id: pay_rate.id,
          pay_rate: converted_rate.round.to_s,
          amount: pay_rate.amount.to_s,
          period: @payroll_run.frequency,
          earning_code: pay_rate.earning_code,
          cost_code: pay_rate.cost_code,
          classification: pay_rate.classification
        }
      end || []

      response.merge(available_pay_rates: available_pay_rates)
    end

    total_pages = (total_count.to_f / limit).ceil
    has_next = page < total_pages
    has_prev = page > 1

    render json: {
      status: 'success',
      message: 'Payroll employees data loaded',
      data: {
        payroll_run: {
          id: @payroll_run.id,
          period_start: @payroll_run.period_start,
          period_end: @payroll_run.period_end,
          frequency: @payroll_run.frequency,
          status: @payroll_run.status,
          payday: @payroll_run.pay_date
        },
        line_items: formatted_items,
        pagination: {
          current_page: page,
          total_pages: total_pages,
          total: total_count,
          limit: limit,
          has_next: has_next,
          has_prev: has_prev
        }
      }
    }
  end

  def vendors_contractors
    authorize @payroll_run

    existing_payee_ids = @payroll_run.payroll_line_items.pluck(:payee_id)
    available_payees = @company.payees.kept.where(payee_type: CONTRACTOR_VENDOR_TYPES)
                               .where.not(id: existing_payee_ids)
                               .select { |payee| payee.respond_to?(:onboarding_complete?) && payee.onboarding_complete? }

    render json: {
      status: 'success',
      message: 'Available vendors and contractors loaded',
      data: {
        payroll_run: {
          id: @payroll_run.id,
          period_start: @payroll_run.period_start,
          period_end: @payroll_run.period_end,
          payday: @payroll_run.pay_date
        },
        available_payees: available_payees.map do |payee|
          {
            id: payee.id,
            full_name: payee.full_name,
            payee_type: payee.payee_type,
            job_start_date: payee.job_start_date
          }
        end
      }
    }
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
    payroll_employee.save!
    payroll_employee.recalculate!
  end

  def add_vendors_contractors
    authorize @payroll_run

    payee_ids = params[:payee_ids] || []
    added_count = 0

    payee_ids.each do |payee_id|
      payee = @company.payees.kept.find_by(id: payee_id, payee_type: CONTRACTOR_VENDOR_TYPES)
      next unless payee&.onboarding_complete?
      next if @payroll_run.payroll_line_items.exists?(payee: payee)

      create_contractor_vendor_line_item(payee)
      added_count += 1
    end

    render json: {
      status: 'success',
      message: "Added #{added_count} vendors/contractors to payroll",
      data: { added_count: added_count }
    }
  end

  def submit_for_approval
    authorize @payroll_run
    @payroll_run.submit_for_approval!
    render json: { status: 'success', message: 'Payroll submitted for approval',
                   payroll_run: { id: @payroll_run.id, status: @payroll_run.status } }
  rescue StandardError => e
    render json: { status: 'error', message: e.message }, status: :unprocessable_content
  end

  def start_processing
    authorize @payroll_run
    @payroll_run.start_processing!
    if @payroll_run.ext_api_id.present?
      service = CheckHqPayrollService.new

      # Preview payroll
      preview_result = service.preview_payroll(@payroll_run.ext_api_id)

      return render json: { status: 'error', message: 'Failed to preview payroll' }, status: :unprocessable_content unless preview_result

      # Approve payroll
      approve_result = service.approve_payroll(@payroll_run.ext_api_id)

      if !approve_result[:success] && approve_result[:error] != 'payroll_already_approved'
        return render json: { status: 'error', message: approve_result[:message] || 'Failed to approve payroll' }, status: :unprocessable_content
      end
    end
    render json: { status: 'success', message: 'Payroll processing started',
                   payroll_run: { id: @payroll_run.id, status: @payroll_run.status } }
  rescue StandardError => e
    render json: { status: 'error', message: e.message }, status: :unprocessable_content
  end

  def mark_as_paid
    authorize @payroll_run
    @payroll_run.mark_as_paid!
    render json: { status: 'success', message: 'Payroll marked as paid',
                   payroll_run: { id: @payroll_run.id, status: @payroll_run.status } }
  rescue StandardError => e
    render json: { status: 'error', message: e.message }, status: :unprocessable_content
  end

  def mark_as_partially_paid
    authorize @payroll_run
    @payroll_run.mark_as_partially_paid!
    render json: { status: 'success', message: 'Payroll marked as partially paid',
                   payroll_run: { id: @payroll_run.id, status: @payroll_run.status } }
  rescue StandardError => e
    render json: { status: 'error', message: e.message }, status: :unprocessable_content
  end

  def correction_info
    authorize @payroll_run

    unless @payroll_run.can_run_correction?
      return render json: {
        status: 'error',
        message: 'Payroll corrections can only be run on paid payrolls'
      }, status: :unprocessable_content
    end

    missed_employees = @payroll_run.find_missed_employees_for_correction

    render json: {
      status: 'success',
      data: {
        payroll_run: {
          id: @payroll_run.id,
          period_start: @payroll_run.period_start,
          period_end: @payroll_run.period_end,
          status: @payroll_run.status,
          can_run_correction: @payroll_run.can_run_correction?
        },
        missed_employees: missed_employees.map do |payee|
          {
            id: payee.id,
            full_name: payee.full_name,
            payee_type: payee.payee_type,
            job_start_date: payee.job_start_date
          }
        end
      }
    }
  end

  def add_missed_employees
    authorize @payroll_run

    unless @payroll_run.can_run_correction?
      return render json: {
        status: 'error',
        message: 'Can only add missed employees to paid payrolls'
      }, status: :unprocessable_content
    end

    missed_employees = @payroll_run.find_missed_employees_for_correction

    if missed_employees.empty?
      return render json: {
        status: 'success',
        message: 'No missed employees found',
        data: { added_employees: [] }
      }
    end

    added_employees = []

    PayrollEmployee.transaction do
      missed_employees.each do |payee|
        engagement = payee.internal_payee_engagement
        next unless engagement

        pay_rate = engagement.payee_pay_rates.order(:created_at).last
        next unless pay_rate&.amount&.positive?

        converted_rate = PayRateConversion.convert_to_payroll_frequency(pay_rate.amount, pay_rate.period, @payroll_run.frequency)
        base_units = calculate_pro_rated_units(payee, pay_rate.period)

        payroll_employee = @payroll_run.payroll_employees.create!(
          payee: payee,
          rate_type: pay_rate.period,
          base_rate: converted_rate,
          base_units: base_units,
          calculation_context: 'current_period',
          selected_pay_rate_id: pay_rate.id
        )

        added_employees << {
          id: payroll_employee.id,
          payee_id: payee.id,
          full_name: payee.full_name,
          payee_type: payee.payee_type,
          base_rate: converted_rate,
          base_units: base_units
        }
      end
    end

    # Recalculate all employees including newly added ones
    @payroll_run.payroll_employees.each(&:recalculate!)

    render json: {
      status: 'success',
      message: "Added #{added_employees.count} missed employees to payroll",
      data: {
        payroll_run: {
          id: @payroll_run.id,
          period_start: @payroll_run.period_start,
          period_end: @payroll_run.period_end,
          status: @payroll_run.status
        },
        added_employees: added_employees
      }
    }
  rescue StandardError => e
    render json: {
      status: 'error',
      message: "Failed to add missed employees: #{e.message}"
    }, status: :unprocessable_content
  end

  private

  def apply_payee_name_search(query, search)
    query.joins(:payee)
         .joins(COMPANY_MEMBER_JOIN)
         .joins(USER_PROFILE_JOIN)
         .joins("LEFT JOIN external_company_members ecm ON payees.payable_type = 'ExternalCompanyMember' AND payees.payable_id = ecm.id")
         .joins('LEFT JOIN business_profiles bp ON ecm.business_profile_id = bp.id')
         .joins('LEFT JOIN user_profiles up2 ON ecm.user_profile_id = up2.id')
         .where("up.first_name ILIKE ? OR up.last_name ILIKE ? OR CONCAT(up.first_name, ' ', up.last_name) ILIKE ? OR bp.company_name ILIKE ? OR up2.first_name ILIKE ? OR up2.last_name ILIKE ? OR CONCAT(up2.first_name, ' ', up2.last_name) ILIKE ?",
                "%#{search}%", "%#{search}%", "%#{search}%", "%#{search}%", "%#{search}%", "%#{search}%", "%#{search}%")
  end

  def extract_payee_names(payee)
    external_member = payee.payable_type == 'ExternalCompanyMember' ? payee.payable : nil
    business_profile = external_member&.business_profile
    user_profile = external_member&.user_profile

    full_name = if payee.payee_type == 'loanout' && user_profile
                  "#{user_profile.first_name} #{user_profile.last_name}".strip
                else
                  payee.full_name
                end

    company_name = payee.payee_type == 'loanout' ? business_profile&.company_name : nil

    { full_name: full_name, company_name: company_name }
  end

  def apply_sorting(query, sort_by, sort_direction)
    return query if sort_by.blank?

    direction = sort_direction == 'desc' ? :desc : :asc

    case sort_by
    when 'name'
      query.joins(:payee)
           .joins(COMPANY_MEMBER_JOIN)
           .joins(USER_PROFILE_JOIN)
           .order(Arel.sql("CONCAT(up.first_name, ' ', up.last_name)") => direction)
    when 'rate'
      query.order(base_rate: direction)
    when 'hours'
      query.order(hours: direction)
    when 'totalGrossWages'
      query.order(total_gross_wages: direction)
    when 'deductions'
      query.order(total_pre_tax_deductions: direction)
    when 'allowances'
      query.order(total_allowances: direction)
    when 'reimbursements'
      query.order(total_reimbursements: direction)
    when 'totalReimbAllowances'
      query.order(Arel.sql('(payroll_employees.total_reimbursements + payroll_employees.total_allowances)') => direction)
    else
      query.order(created_at: direction)
    end
  end

  def apply_employee_sorting(employees, sort_by, sort_direction)
    return employees if sort_by.blank?

    # If employees is an array (after search filtering), convert to relation for sorting
    if employees.is_a?(Array)
      employee_ids = employees.map(&:id)
      employees = @payroll_run.payroll_employees.where(id: employee_ids)
    end

    # Ensure sort_direction is safe
    direction = sort_direction == 'desc' ? :desc : :asc

    case sort_by
    when 'name'
      employees.joins(:payee)
               .joins(COMPANY_MEMBER_JOIN)
               .joins(USER_PROFILE_JOIN)
               .order(Arel.sql("CONCAT(up.first_name, ' ', up.last_name)") => direction)
    when 'rate'
      employees.order(base_rate: direction)
    when 'hours'
      employees.order(hours: direction)
    when 'increments'
      employees.order(total_increments: direction)
    when 'totalGrossWages'
      employees.order(total_gross_wages: direction)
    when 'deductions'
      employees.order(total_pre_tax_deductions: direction)
    when 'allowances'
      employees.order(total_allowances: direction)
    when 'reimbursements'
      employees.order(total_reimbursements: direction)
    when 'totalReimbAllowances'
      employees.order(Arel.sql('(payroll_employees.total_reimbursements + payroll_employees.total_allowances)') => direction)
    else
      employees.order(created_at: direction)
    end
  end

  def setup_payroll_run
    @payroll_run = PayrollRun.new(payroll_run_params)
    @payroll_run.company = @company
    @payroll_run.payroll_config = @company.payroll_config
    @payroll_run.frequency = @company.payroll_config&.frequency
    # Revisit this    @payroll_run.frequency = 'weekly'
    @payroll_run.status = 'draft'
    @payroll_run.payroll_type ||= 'regular'

    set_payday
  end

  def set_payday
    return unless @company.payroll_config

    payday = get_next_payday(@company.payroll_config)
    @payroll_run.pay_date = payday if payday
  end

  def process_payroll_creation
    create_check_hq_payroll
    create_line_items
    create_payroll_adjustments_and_calculations

    render_success_response
  rescue StandardError => e
    handle_creation_error(e)
  end

  def create_line_items
    create_payroll_line_items
  end

  def process_checkhq_preview
    return if @payroll_run.ext_api_id.blank?

    checkhq_preview = get_checkhq_preview
    update_employee_taxes_from_checkhq(checkhq_preview) if checkhq_preview
  end

  def render_success_response
    render json: {
      status: 'success',
      message: 'Payroll run created successfully',
      data: {
        payroll_run: {
          id: @payroll_run.id,
          period_start: @payroll_run.period_start,
          period_end: @payroll_run.period_end,
          frequency: @payroll_run.frequency,
          status: @payroll_run.status,
          payday: @payroll_run.pay_date
        }
      }
    }, status: :created
  end

  def handle_creation_error(error)
    @payroll_run.payroll_employees.update_all(payroll_line_item_id: nil)
    @payroll_run.destroy
    Rails.logger.error "Payroll creation failed: #{sanitize_for_log(error.message)}"
    render json: {
      status: 'error',
      message: "Failed to create payroll in CheckHQ: #{error.message}"
    }, status: :unprocessable_content
  end

  def render_validation_errors
    Rails.logger.error "PayrollRun validation failed: #{sanitize_for_log(@payroll_run.errors.full_messages.join(', '))}"
    render json: { errors: @payroll_run.errors.full_messages }, status: :unprocessable_content
  end

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = policy_scope(Company).find(id)
  rescue ActiveRecord::RecordNotFound
    Rails.logger.error "Company not found: #{id}, User: #{Current.user_profile&.id}"
    render json: { status: 'error', message: 'Resource not found' }, status: :not_found
  end

  def set_payroll_run
    id = validate_and_convert_id(:id)
    return unless id

    @payroll_run = @company.payroll_runs.find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Payroll run not found' }, status: :not_found
  end

  def format_simple_line_item(item)
    format_detailed_line_item(item)
  end

  def payroll_run_params
    params.expect(
      payroll_run: %i[payroll_type period_start period_end
                      run_date description status frequency related_payroll_id]
    )
  end

  def off_cycle_params
    params.expect(
      payroll_run: [:period_start,
                    :period_end,
                    :pay_date,
                    :run_date,
                    :purpose,
                    :related_payroll_id,
                    :force_supplemental_withholding,
                    :apply_benefits,
                    :apply_post_tax_deductions,
                    { employee_ids: [] }]
    ).tap do |p|
      # Convert string dates to Date objects
      p[:period_start] = Date.parse(p[:period_start]) if p[:period_start].is_a?(String)
      p[:period_end] = Date.parse(p[:period_end]) if p[:period_end].is_a?(String)
      p[:pay_date] = Date.parse(p[:pay_date]) if p[:pay_date].is_a?(String)
      p[:run_date] = Date.parse(p[:run_date]) if p[:run_date].present? && p[:run_date].is_a?(String)
    end
  end

  def sync_off_cycle_to_checkhq(payroll_run)
    check_hq_service = CheckHqPayrollService.new

    result = check_hq_service.create_off_cycle_payroll(
      {
        company: @company.ext_api_id,
        period_start: payroll_run.period_start,
        period_end: payroll_run.period_end,
        payday: payroll_run.pay_date,
        pay_frequency: payroll_run.frequency
      },
      payroll_run.off_cycle_options
    )

    if result[:success] || result['id']
      ext_api_id = result['id'] || result[:data]['id']
      payroll_run.update(ext_api_id: ext_api_id)
    else
      Rails.logger.error("Failed to sync off-cycle payroll to CheckHQ: #{result[:error]}")
    end
  rescue StandardError => e
    Rails.logger.error("Error syncing off-cycle payroll to CheckHQ: #{e.message}")
  end

  def company_has_retroactive_project?
    @company.payroll_config&.start_date.present? &&
      @company.created_at.present? &&
      @company.payroll_config.start_date.to_date < @company.created_at.to_date
  end

  def calculate_payroll_dates(config)
    payday = next_payday_from_config(config)
    schedule_day = payday - 6.days
    [schedule_day, payday]
  end

  def next_payday_from_config(config)
    config.start_date + calculate_interval_from_frequency(config.frequency)
  end

  def calculate_interval_from_frequency(frequency)
    case frequency
    when 'weekly' then 1.week
    when 'bi_weekly' then 2.weeks
    when 'monthly' then 1.month
    else
      raise ArgumentError, "Unsupported frequency: #{frequency}"
    end
  end

  def calculate_paying_week(payday)
    payday - 1.week
  end

  def calculate_unpaid_weeks(config)
    return [] unless config.start_date && config.ext_api_id

    check_hq_service = CheckHqCompanyService.new
    paydays_response = check_hq_service.get_paydays(config.ext_api_id, config.start_date)

    return [] unless paydays_response[:success]

    all_weeks = paydays_response[:data]['results']
                .select { |period| Date.parse(period['period_end']) <= Date.current + 1.month }
                .map do |period|
                  {
                    period_start: Date.parse(period['period_start']),
                    period_end: Date.parse(period['period_end'])
                  }
    end

    # Batch query for existing runs
    existing_periods = @company.payroll_runs
                               .where(period_start: all_weeks.pluck(:period_start))
                               .pluck(:period_start, :period_end)
                               .to_set

    # Filter unpaid weeks
    all_weeks.reject { |w| existing_periods.include?([w[:period_start], w[:period_end]]) }.reverse
  end

  def get_next_payday(config)
    return nil unless config.start_date && config.ext_api_id

    check_hq_service = CheckHqCompanyService.new
    paydays_response = check_hq_service.get_paydays(config.ext_api_id, config.start_date)

    return nil unless paydays_response[:success]

    next_payday = paydays_response[:data]['results']
                  .find { |period| Date.parse(period['payday']) >= Date.current }

    next_payday ? Date.parse(next_payday['payday']) : nil
  end

  def calculate_paid_weeks(config)
    return [] unless config.start_date

    current_monday = config.start_date.beginning_of_week
    today = Date.current
    all_weeks = []

    # Generate all weeks
    while current_monday < today.beginning_of_week
      week_end = current_monday + 6.days
      all_weeks << { period_start: current_monday, period_end: week_end }
      current_monday += 1.week
    end

    # Batch query for existing runs
    existing_periods = @company.payroll_runs
                               .where(period_start: all_weeks.pluck(:period_start))
                               .pluck(:period_start, :period_end)
                               .to_set

    # Filter paid weeks
    all_weeks.select { |w| existing_periods.include?([w[:period_start], w[:period_end]]) }.reverse
  end

  def create_payroll_line_items
    eligible_payees = @company.payees.kept.where(payee_type: EMPLOYEE_LOANOUT_TYPES)
                              .includes(internal_payee_engagement: %i[payee_pay_rates payee_adjustments])
                              .where('job_start_date IS NULL OR job_start_date <= ?', @payroll_run.period_end)
                              .select(&:onboarding_complete?)

    create_payroll_employees_from_payees(eligible_payees)
  end

  def create_payroll_employees_from_payees(eligible_payees)
    payroll_employees_data = []
    eligible_payees.each do |payee|
      engagement = payee.internal_payee_engagement
      next unless engagement

      # Get historical data based on payroll period end date
      pay_rate = engagement.payee_pay_rates.find_by(classification: 'default') || engagement.payee_pay_rates.order(:created_at).last
      next unless pay_rate&.amount&.positive?

      # Calculate base_rate based on pay rate type
      base_rate = if pay_rate.hourly_rate&.positive?
                    frequency_hours = @payroll_run.frequency == 'biweekly' ? 80 : 40
                    pay_rate.hourly_rate * frequency_hours
                  else
                    # Fallback to pay_rate.amount for weekly/monthly rates
                    pay_rate.amount
                  end

      base_units = calculate_pro_rated_units(payee, pay_rate.period)

      payroll_employees_data << {
        payee: payee,
        rate_type: pay_rate.period,
        base_rate: base_rate,
        base_units: base_units,
        calculation_context: 'current_period',
        selected_pay_rate_id: pay_rate.id
      }
    end

    PayrollEmployee.transaction do
      payroll_employees_data.each do |data|
        employee = @payroll_run.payroll_employees.new(data)
        next if employee.save

        Rails.logger.error "PayrollEmployee creation failed for #{sanitize_for_log(data[:payee].full_name)}: #{sanitize_for_log(employee.errors.full_messages.join(', '))}"

        raise ActiveRecord::RecordInvalid, employee
      end
    end
  end

  def calculate_pro_rated_units(payee, rate_period)
    return 1.0 unless payee.job_start_date
    return 0.0 if payee.job_start_date > @payroll_run.period_end
    return 1.0 if payee.job_start_date <= @payroll_run.period_start

    case rate_period
    when 'weekly'
      days_worked = (@payroll_run.period_end - payee.job_start_date + 1).to_i
      total_days = (@payroll_run.period_end - @payroll_run.period_start + 1).to_i
      (days_worked.to_f / total_days).round(2)
    when 'daily'
      (@payroll_run.period_end - payee.job_start_date + 1).to_i
    when 'hourly'
      days_worked = (@payroll_run.period_end - payee.job_start_date + 1).to_i
      (days_worked * 8).to_f
    else
      1.0
    end
  end

  def create_contractor_vendor_line_item(payee)
    @payroll_run.payroll_line_items.create!(
      payee: payee,
      base_rate: 0,
      base_units: 1.0,
      rate_type: 'fixed'
    )
  end

  def populate_line_items(line_items)
    count = 0
    errors = []

    line_items.compact.each do |line_item|
      line_item.populate_line_item_data!
      count += 1
    rescue StandardError => e
      errors << "Failed to populate line item #{line_item.id}: #{e.message}"
    end

    [count, errors]
  end

  def calculate_system_fees
    estimated_gross = @payroll_run.payroll_employees.sum(:gross_base) || 0
    line_item_count = @payroll_run.payroll_employees.count

    super_admin_fee = (estimated_gross * 0.03).round(2)
    postage_fee = line_item_count * 0.55

    {
      super_admin_fee: super_admin_fee,
      postage_fee: postage_fee,
      total_fees: super_admin_fee + postage_fee
    }
  end

  def create_payroll_adjustments_and_calculations
    @payroll_run.payroll_employees.each(&:recalculate!)
  end

  def format_line_item_data(line_item)
    return {} unless line_item

    format_detailed_line_item(line_item)
  end

  def sanitize_for_log(input)
    ERB::Util.html_escape(input.to_s.gsub(/[\r\n]/, ' ').strip)
  end

  def create_check_hq_payroll
    return if @payroll_run.company.ext_api_id.blank?
    return if @payroll_run.company.bank_config.blank?

    bank_config = @payroll_run.company.bank_config
    funding_method = bank_config.default_method == 'wire' ? 'wire' : 'ach'
    bank_account_id = bank_config.default_method == 'wire' ? bank_config.ext_api_id_wire : bank_config.ext_api_id_ach

    return if bank_account_id.blank?

    calculate_payday(@payroll_run.period_end)
    payroll_data = {
      company: @payroll_run.company.ext_api_id,
      period_start: @payroll_run.period_start,
      period_end: @payroll_run.period_end,
      payday: @payroll_run.pay_date,
      processing_period: 'three_day',
      type: 'regular',
      pay_frequency: @payroll_run.frequency,
      funding_payment_method: funding_method,
      bank_account: bank_account_id
    }
    payroll_service = CheckHqPayrollService.new
    result = payroll_service.create_payroll(payroll_data)
    raise StandardError, 'No payroll ID returned from Check HQ' unless result && result['id']

    @payroll_run.update_column(:ext_api_id, result['id'])
  end

  def calculate_payday(period_end)
    # Find next Thursday after period_end
    days_until_thursday = (4 - period_end.wday) % 7
    days_until_thursday = 7 if days_until_thursday.zero? # If period_end is Thursday, get next Thursday

    next_thursday = period_end + days_until_thursday.days

    # If difference between end date and next Thursday is greater than 3, use next Thursday
    # Otherwise use the Thursday after that
    if (next_thursday - period_end).to_i > 3
      next_thursday
    else
      next_thursday + 7.days
    end
  end

  def filter_employees_by_search(employees, search)
    return employees if search.blank?

    employees.select do |employee|
      payee = employee.payee
      full_name = if payee.payee_type == 'loanout' && payee.payable_type == 'ExternalCompanyMember'
                    user_profile = payee.payable&.user_profile
                    user_profile ? "#{user_profile.first_name} #{user_profile.last_name}".strip : payee.full_name
                  else
                    payee.full_name
                  end
      full_name.to_s.downcase.include?(search.downcase)
    end
  end

  def sort_employees_by_increment_total(employees, direction = 'desc')
    employees.sort_by { |employee| employee.total_increments || 0 }
             .then { |sorted| direction == 'desc' ? sorted.reverse : sorted }
  end

  def normalize_frequency
    final_frequency = @payroll_run.frequency || @company.payroll_config&.frequency
    Rails.logger.info "Original frequency: #{final_frequency}, Params frequency: #{params[:payroll_run][:frequency]}"

    normalized = case final_frequency&.downcase
                 when 'biweekly', 'bi-weekly', 'bi_weekly' then 'bi_weekly'
                 when 'weekly' then 'weekly'
                 when 'monthly' then 'monthly'
                 else 'weekly'
                 end

    Rails.logger.info "Normalized frequency: #{normalized}"
    normalized
  end
end
