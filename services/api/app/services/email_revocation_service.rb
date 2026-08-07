class EmailRevocationService
  def self.revoke_email(email_log_id)
    email_log = EmailLog.find(email_log_id)

    return { success: false, error: 'Email cannot be revoked' } unless email_log.can_revoke?

    email_log.revoke!

    # Send revocation notice to recipient
    send_revocation_notice(email_log)

    { success: true, message: 'Email revoked successfully' }
  rescue ActiveRecord::RecordNotFound
    { success: false, error: 'Email log not found' }
  rescue StandardError => e
    { success: false, error: e.message }
  end

  def self.send_revocation_notice(email_log)
    PayeeOnboardingMailer.revocation_notice(
      email_log.recipient_email,
      email_log.subject,
      email_log.payee.internal_payee_engagement&.company&.name || 'Company'
    ).deliver_now
  rescue StandardError => e
    Rails.logger.error "Failed to send revocation notice: #{e.message}"
  end
end
