class PayrollAdjustmentService
  def initialize(current_user:, company:)
    @current_user = current_user
    @company = company
  end

  def create_adjustment_run(original_payroll_run_id:, adjustment_items:)
    ActiveRecord::Base.transaction do
      original_run = PayrollRun.find(original_payroll_run_id)
      validate_adjustment_eligibility(original_run)

      adjustment_run = create_adjustment_payroll_run(original_run)
      create_adjustment_line_items(adjustment_run, adjustment_items)

      adjustment_run
    end
  rescue StandardError => e
    Rails.logger.error "PayrollAdjustmentService failed: #{sanitize_for_log(e.message)}"
    { error: e.message }
  end

  private

  def validate_adjustment_eligibility(original_run)
    raise StandardError, 'Payroll run cannot be adjusted' unless original_run.can_be_adjusted?
    raise StandardError, 'Company must use same_week calculation mode' unless @company.payroll_config&.same_week?
  end

  def create_adjustment_payroll_run(original_run)
    period_end = original_run.period_end + 1.day
    PayrollRun.create!(
      company: @company,
      payroll_config: @company.payroll_config,
      is_adjustment_run: true,
      adjusts_for: original_run,
      period_start: original_run.period_start + 1.day,
      period_end: period_end,
      run_date: [Date.current, period_end + 1.day].max,
      frequency: original_run.frequency,
      payroll_type: 'correction',
      status: 'draft'
    )
  end

  def create_adjustment_line_items(adjustment_run, adjustment_items)
    adjustment_items.each do |item|
      payee = Payee.find(item[:payee_id])

      PayrollEmployee.create!(
        payroll_run: adjustment_run,
        payee: payee,
        calculation_context: 'catch_up',
        base_rate: item[:base_rate],
        base_units: item[:base_units],
        rate_type: item[:rate_type]
      )
    end
  end

  def sanitize_for_log(input)
    ERB::Util.html_escape(input.to_s.gsub(/[\r\n]/, ' ').strip)
  end
end
