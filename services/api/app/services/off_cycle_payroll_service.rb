class OffCyclePayrollService
  class << self
    def create(company:, params:)
      new(company: company, params: params).create
    end
  end

  def initialize(company:, params:)
    @company = company
    @params = params
  end

  def create
    ActiveRecord::Base.transaction do
      validate_params!

      payroll_run = PayrollRun.create!(payroll_attributes)

      # Create all eligible employees
      employee_ids = find_eligible_employee_ids(payroll_run)
      create_payroll_employees(payroll_run, employee_ids) if employee_ids.any?

      { success: true, payroll_run: payroll_run }
    rescue ActiveRecord::RecordInvalid => e
      { success: false, errors: e.record.errors.full_messages }
    rescue StandardError => e
      { success: false, errors: [e.message] }
    end
  end

  private

  attr_reader :company, :params

  def validate_params!
    raise ArgumentError, 'Period start date is required' unless params[:period_start]
    raise ArgumentError, 'Period end date is required' unless params[:period_end]
    raise ArgumentError, 'Pay date is required' unless params[:pay_date]
    raise ArgumentError, 'Purpose is required for off-cycle payroll' unless params[:purpose]

    validate_period_eligibility!
  end

  def validate_period_eligibility!
    period_start = params[:period_start]
    period_end = params[:period_end]

    # Check if payroll config start date is before company creation (retroactive project)
    allow_all_periods = company.payroll_config&.start_date.present? &&
                        company.created_at.present? &&
                        company.payroll_config.start_date.to_date < company.created_at.to_date

    return if allow_all_periods

    # Require a paid regular payroll for this period
    paid_payroll = company.payroll_runs
                          .where(payroll_type: 'regular')
                          .where(status: %w[paid partially_paid])
                          .exists?(period_start: period_start, period_end: period_end)

    return if paid_payroll

    raise ArgumentError, 'Off-cycle payroll can only be created for periods with a paid regular payroll'
  end

  def payroll_attributes
    {
      company: company,
      payroll_config: company.payroll_config,
      payroll_type: 'off_cycle',
      period_start: params[:period_start],
      period_end: params[:period_end],
      pay_date: params[:pay_date],
      run_date: params[:run_date] || params[:pay_date],
      purpose: params[:purpose],
      related_payroll_id: params[:related_payroll_id],
      off_cycle_options: build_off_cycle_options,
      frequency: company.payroll_config&.frequency,
      status: 'draft'
    }
  end

  def build_off_cycle_options
    {
      'force_supplemental_withholding' => params[:force_supplemental_withholding] || false,
      'apply_benefits' => params[:apply_benefits] || false,
      'apply_post_tax_deductions' => params[:apply_post_tax_deductions] || false
    }
  end

  def find_eligible_employee_ids(payroll_run)
    company.payees.kept
           .where(payee_type: PayrollRun::ELIGIBLE_PAYEE_TYPES)
           .where('job_start_date IS NULL OR job_start_date <= ?', payroll_run.period_end)
           .where(onboarded: true)
           .ids
  end

  def create_payroll_employees(payroll_run, employee_ids)
    # Get employees already paid in this period
    already_paid_employee_ids = payroll_run.employees_paid_in_period

    payroll_employees_data = []

    employee_ids.each do |employee_id|
      # Skip if employee was already paid in this period
      if already_paid_employee_ids.include?(employee_id)
        Rails.logger.info("Skipping employee #{employee_id} - already paid in period #{payroll_run.period_start} to #{payroll_run.period_end}")
        next
      end

      employee = company.payees.find(employee_id)
      engagement = employee.internal_payee_engagement
      next unless engagement

      # Get pay rate (prefer 'default' classification, fallback to latest)
      pay_rate = engagement.payee_pay_rates.find_by(classification: 'default') ||
                 engagement.payee_pay_rates.order(:created_at).last
      next unless pay_rate&.amount&.positive?

      # Calculate base_rate based on pay rate type
      base_rate = if pay_rate.hourly_rate&.positive?
                    frequency_hours = payroll_run.frequency == 'biweekly' ? 80 : 40
                    pay_rate.hourly_rate * frequency_hours
                  else
                    # Fallback to pay_rate.amount for weekly/monthly rates
                    pay_rate.amount
                  end

      # Calculate pro-rated units
      base_units = calculate_pro_rated_units(employee, pay_rate.period, payroll_run)

      payroll_employees_data << {
        payee: employee,
        rate_type: pay_rate.period,
        base_rate: base_rate,
        base_units: base_units,
        calculation_context: 'current_period',
        selected_pay_rate_id: pay_rate.id
      }
    end

    # Create payroll employees in transaction
    PayrollEmployee.transaction do
      payroll_employees_data.each do |data|
        payroll_run.payroll_employees.create!(data)
      end
    end
  end

  def calculate_pro_rated_units(payee, rate_period, payroll_run)
    return 1.0 unless payee.job_start_date
    return 0.0 if payee.job_start_date > payroll_run.period_end
    return 1.0 if payee.job_start_date <= payroll_run.period_start

    case rate_period
    when 'weekly'
      days_worked = (payroll_run.period_end - payee.job_start_date + 1).to_i
      total_days = (payroll_run.period_end - payroll_run.period_start + 1).to_i
      (days_worked.to_f / total_days).round(2)
    when 'daily'
      (payroll_run.period_end - payee.job_start_date + 1).to_i
    when 'hourly'
      days_worked = (payroll_run.period_end - payee.job_start_date + 1).to_i
      (days_worked * 8).to_f
    else
      1.0
    end
  end
end
