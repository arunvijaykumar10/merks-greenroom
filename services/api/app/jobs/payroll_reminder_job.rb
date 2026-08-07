class PayrollReminderJob < ApplicationJob
  include LogSanitization

  queue_as :default

  def perform
    PayrollConfig.active.approved.includes(:company).find_each do |config|
      next_payroll_date = calculate_next_payroll_date(config)
      days_until_payroll = (next_payroll_date - Date.current).to_i

      # Send reminder 3 days before payroll is due
      send_payroll_reminder(config, next_payroll_date) if days_until_payroll <= 3 && days_until_payroll.positive?
    rescue StandardError => e
      Rails.logger.error "Failed to send payroll reminder for company #{sanitize_for_log(config.company.name)}: #{sanitize_for_log(e.message)}"
    end
  end

  private

  def calculate_next_payroll_date(config)
    return Date.current + 1.week if config.start_date > Date.current

    case config.frequency
    when 'weekly'
      config.start_date + (([0, (Date.current - config.start_date).to_i].max / 7) + 1).weeks
    when 'bi_weekly'
      config.start_date + ((([0, (Date.current - config.start_date).to_i].max / 14) + 1) * 2.weeks)
    when 'monthly'
      next_month = Date.current.next_month
      Date.new(next_month.year, next_month.month, [config.start_date.day, next_month.end_of_month.day].min)
    else
      Date.current + 1.week
    end
  end

  def send_payroll_reminder(config, payroll_date)
    # Send notification via Solid Cable
    begin
      ActionCable.server.broadcast(
        "company_#{config.company.id}",
        {
          type: 'payroll_reminder',
          message: "Payroll due in 3 days (#{payroll_date.strftime('%B %d, %Y')})",
          company_id: config.company.id,
          payroll_date: payroll_date.iso8601,
          frequency: config.frequency,
          priority: 'high',
          timestamp: Time.current.iso8601
        }
      )
    rescue StandardError => e
      Rails.logger.error "Failed to broadcast payroll reminder: #{sanitize_for_log(e.message)}"
    end

    # amazonq-ignore-next-line CWE-117: Using sanitize_for_log for company name, payroll_date is Date object (safe)
    Rails.logger.info "Sent payroll reminder notification to company #{sanitize_for_log(config.company.name)} for #{payroll_date}"
  end
end
