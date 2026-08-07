class PayrollCalculator
  def self.calculate(start_date, frequency)
    start_date = Date.parse(start_date) if start_date.is_a?(String)

    case frequency.downcase
    when 'weekly'
      calculate_weekly(start_date)
    when 'biweekly'
      calculate_biweekly(start_date)
    else
      calculate_weekly(start_date)
    end
  end

  def self.calculate_weekly(start_date)
    # Find Monday of the week containing start_date
    days_from_monday = start_date.wday.zero? ? 6 : start_date.wday - 1
    period_start = start_date - days_from_monday
    period_end = period_start + 6

    # Next Thursday after period end
    payday = period_end + ((4 - period_end.wday) % 7)
    payday += 7 if payday <= period_end

    {
      first_period_start: period_start,
      first_period_end: period_end,
      first_payday: payday
    }
  end

  def self.calculate_biweekly(start_date)
    # Find Monday of the week containing start_date
    days_from_monday = start_date.wday.zero? ? 6 : start_date.wday - 1
    period_start = start_date - days_from_monday
    period_end = period_start + 13

    # Thursday after period end
    payday = period_end + ((4 - period_end.wday) % 7)
    payday += 7 if payday <= period_end

    {
      first_period_start: period_start,
      first_period_end: period_end,
      first_payday: payday
    }
  end
end
