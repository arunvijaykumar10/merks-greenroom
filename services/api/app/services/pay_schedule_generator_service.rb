class PayScheduleGeneratorService
  def self.generate_for_payroll_config(payroll_config)
    new(payroll_config).generate_schedules
  end

  def initialize(payroll_config)
    @payroll_config = payroll_config
    @company = payroll_config.company
  end

  def generate_schedules
    return unless @payroll_config.start_date && @payroll_config.frequency

    # Clear existing schedules for this year
    @company.pay_schedules.for_year(Date.current.year).destroy_all

    case @payroll_config.frequency.downcase
    when 'weekly'
      generate_weekly_schedules
    when 'biweekly', 'bi-weekly'
      generate_biweekly_schedules
    else
      generate_weekly_schedules
    end
  end

  private

  def generate_weekly_schedules
    start_date = @payroll_config.start_date
    year_end = Date.current.end_of_year

    # Find Monday of the week containing start_date
    days_from_monday = start_date.wday.zero? ? 6 : start_date.wday - 1
    period_start = start_date - days_from_monday

    while period_start <= year_end
      period_end = period_start + 6.days
      payday = calculate_payday(period_end)

      @company.pay_schedules.create!(
        payroll_config: @payroll_config,
        period_start: period_start,
        period_end: period_end,
        payday: payday
      )

      period_start += 7.days
    end
  end

  def generate_biweekly_schedules
    start_date = @payroll_config.start_date
    year_end = Date.current.end_of_year

    # Find Monday of the week containing start_date
    days_from_monday = start_date.wday.zero? ? 6 : start_date.wday - 1
    period_start = start_date - days_from_monday

    while period_start <= year_end
      period_end = period_start + 13.days
      payday = calculate_payday(period_end)

      @company.pay_schedules.create!(
        payroll_config: @payroll_config,
        period_start: period_start,
        period_end: period_end,
        payday: payday
      )

      period_start += 14.days
    end
  end

  def calculate_payday(period_end)
    # Thursday after period end
    payday = period_end + ((4 - period_end.wday) % 7)
    payday += 7 if payday <= period_end
    payday
  end
end
