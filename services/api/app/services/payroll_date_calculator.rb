class PayrollDateCalculator
  def self.calculate_next_period(company)
    config = company.payroll_config
    return nil unless config&.frequency

    last_run = company.payroll_runs.order(:period_end_date).last

    case config.frequency
    when 'weekly'
      calculate_weekly_period(config, last_run)
    when 'biweekly'
      calculate_biweekly_period(config, last_run)
    when 'monthly'
      calculate_monthly_period(config, last_run)
    else
      raise ArgumentError, 'Unknown payroll frequency'
    end
  end

  def self.calculate_weekly_period(config, last_run)
    start_date = if last_run
                   last_run.period_end_date + 1.day
                 else
                   config.start_date
                 end
    end_date = start_date + 6.days

    { start_date: start_date, end_date: end_date }
  end

  def self.calculate_biweekly_period(config, last_run)
    start_date = if last_run
                   last_run.period_end_date + 1.day
                 else
                   config.start_date
                 end
    end_date = start_date + 13.days

    { start_date: start_date, end_date: end_date }
  end

  def self.calculate_monthly_period(config, last_run)
    start_date = if last_run
                   last_run.period_end_date + 1.day
                 else
                   config.start_date
                 end
    end_date = start_date.end_of_month

    { start_date: start_date, end_date: end_date }
  end
end
