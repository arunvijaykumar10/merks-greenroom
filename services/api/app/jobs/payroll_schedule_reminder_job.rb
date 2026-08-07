class PayrollScheduleReminderJob < ApplicationJob
  queue_as :default
  include LogSanitization

  def perform
    Company.joins(:payroll_config).where(approved: true).find_each do |company|
      send_schedule_reminder_if_due(company)
    end
  end

  private

  def send_schedule_reminder_if_due(company)
    config = company.payroll_config
    return unless config

    schedule_day = Date.current.beginning_of_week
    return unless schedule_day == Date.current

    unpaid_weeks = calculate_unpaid_weeks(company, config)
    return if unpaid_weeks.empty?

    company_admins = company.user_profiles
                            .joins(:company_members)
                            .joins('JOIN access_roles ON company_members.access_role_id = access_roles.id')
                            .where(access_roles: { role_type: 'admin' })
                            .includes(:notification_preference)

    admins_wanting_reminders = company_admins.select { |admin| user_wants_payroll_reminders?(admin) }
    return if admins_wanting_reminders.empty?

    recent_period = unpaid_weeks.first
    payday = calculate_payday(config, recent_period[:period_end])

    Mailer.payroll_reminder(
      company,
      {
        frequency: config.frequency,
        payday: payday.to_s,
        company_id: company.id,
        payroll_config_id: config.id,
        period_start: recent_period[:period_start].to_s,
        period_end: recent_period[:period_end].to_s,
        schedule_day: schedule_day.to_s
      }
    ).deliver_now

    Rails.logger.info "Sent payroll schedule reminder to company #{sanitize_for_log(company.name)} for schedule day #{sanitize_for_log(schedule_day.to_s)}"
  end

  def calculate_unpaid_weeks(company, config)
    return [] unless config.start_date

    current_monday = config.start_date.beginning_of_week
    today = Date.current
    all_weeks = []

    while current_monday < today.beginning_of_week
      week_end = current_monday + 6.days
      all_weeks << { period_start: current_monday, period_end: week_end }
      current_monday += 1.week
    end

    existing_periods = company.payroll_runs
                              .where(period_start: all_weeks.pluck(:period_start))
                              .pluck(:period_start, :period_end)
                              .to_set

    all_weeks.reject { |w| existing_periods.include?([w[:period_start], w[:period_end]]) }.reverse
  end

  def calculate_payday(config, period_end)
    case config.period || 'in_arrears'
    when 'same_week'
      period_end + 4.days
    when 'in_arrears'
      period_end + 7.days
    else
      period_end + 4.days
    end
  end

  def user_wants_payroll_reminders?(user_profile)
    preference = user_profile.notification_preference
    return true unless preference

    preference.payroll_run_reminders_enabled?
  end
end
