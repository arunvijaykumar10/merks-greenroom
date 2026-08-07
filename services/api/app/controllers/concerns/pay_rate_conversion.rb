module PayRateConversion
  extend ActiveSupport::Concern

  def self.convert_to_payroll_frequency(amount, period, payroll_frequency)
    return amount if period == payroll_frequency

    # Direct conversion to avoid intermediate overflow
    case [period, payroll_frequency]
    when %w[hourly weekly] then amount * 40
    when %w[hourly biweekly], %w[hourly bi_weekly] then amount * 80
    when %w[hourly monthly] then amount * 173.33
    when %w[daily weekly] then amount * 7
    when %w[daily biweekly], %w[daily bi_weekly] then amount * 14
    when %w[daily monthly] then amount * 30.42
    when %w[weekly biweekly], %w[weekly bi_weekly] then amount * 2
    when %w[weekly monthly] then amount * 4.33
    when %w[biweekly weekly], %w[bi_weekly weekly] then amount / 2
    when %w[biweekly monthly], %w[bi_weekly monthly] then amount * 2.17
    when %w[monthly weekly] then amount / 4.33
    when %w[monthly biweekly], %w[monthly bi_weekly] then amount / 2.17
    when %w[yearly weekly] then amount / 52
    when %w[yearly biweekly], %w[yearly bi_weekly] then amount / 26
    when %w[yearly monthly] then amount / 12
    else amount
    end
  end
end
