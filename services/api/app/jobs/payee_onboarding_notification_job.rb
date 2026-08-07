class PayeeOnboardingNotificationJob < ApplicationJob
  queue_as :default
  include LogSanitization

  def perform(payee_id, notification_type, onboarding_url: nil, subject: nil, message: nil, attachments: [],
              cc_emails: [])
    payee = Payee.find(payee_id)
    recipient_email = get_payee_email(payee)

    email_log = create_email_log(payee, recipient_email, cc_emails, attachments, notification_type, subject)

    mail = case notification_type.to_sym
           when :self_onboarding
             PayeeOnboardingMailer.self_onboarding_alert(payee, onboarding_url,
                                                         attachments: attachments,
                                                         cc_emails: cc_emails)
           when :manual_complete
             PayeeOnboardingMailer.manual_onboarding_complete(payee,
                                                              attachments: attachments,
                                                              cc_emails: cc_emails)
           when :custom_message
             PayeeOnboardingMailer.custom_message(payee, subject, message,
                                                  attachments: attachments,
                                                  cc_emails: cc_emails)
           else
             raise ArgumentError, "Unknown notification type: #{notification_type}"
           end
    mail.deliver_now

    email_log.update!(
      status: :sent,
      sent_at: Time.current,
      message_id: mail.message_id
    )
  rescue ActiveRecord::RecordNotFound
    Rails.logger.error "Payee with ID #{sanitize_for_log(payee_id.to_s)} not found for onboarding notification"
  rescue StandardError => e
    email_log&.update(status: :failed, error_message: e.message)
    Rails.logger.error "Failed to send onboarding notification for payee #{sanitize_for_log(payee_id.to_s)}: #{sanitize_for_log(e.message)}"
    raise e
  end

  private

  def get_payee_email(payee)
    if payee.payable_type == 'CompanyMember'
      payee.payable&.profile&.email
    elsif payee.payable_type == 'ExternalCompanyMember'
      payee.payable&.business_profile&.email
    end
  end

  def create_email_log(payee, recipient_email, cc_emails, attachments, notification_type, custom_subject = nil)
    total_size = attachments.sum { |a| a.respond_to?(:size) ? a.size : File.size(a) }

    subject = case notification_type.to_sym
              when :self_onboarding
                'Action Required: Complete Your Onboarding'
              when :manual_complete
                'Onboarding Complete - Welcome'
              when :custom_message
                custom_subject
              else
                raise ArgumentError, "Unknown notification type: #{notification_type}"
              end

    payee.email_logs.create!(
      recipient_email: recipient_email,
      cc_emails: cc_emails,
      subject: subject,
      attachment_count: attachments.size,
      total_attachment_size: total_size,
      status: :pending,
      metadata: { notification_type: notification_type }
    )
  end
end
