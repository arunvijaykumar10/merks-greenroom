class PrePayReminderJob < ApplicationJob
  queue_as :default

  def perform(payee_id = nil)
    if payee_id
      payee = Payee.find(payee_id)
      return unless %w[contractor vendor].include?(payee.payee_type)

      Mailer.pre_pay_reminder(payee).deliver_now
    else
      now = Time.current
      return unless now.month == 12 && now.day == 5 && now.hour.zero? && now.min == 5

      Payee.where(payee_type: %w[contractor vendor]).find_each do |payee|
        PrePayReminderJob.perform_later(payee.id)
      end

      Rails.logger.info "Prepay reminders queued for #{Payee.where(payee_type: %w[contractor vendor]).count} payees"
    end
  end
end
