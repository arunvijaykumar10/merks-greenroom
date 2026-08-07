class PayeeOnboardingMailer < ApplicationMailer
  include LogSanitization

  MAX_ATTACHMENTS = 5
  MAX_ATTACHMENT_SIZE = 25.megabytes
  MAX_TOTAL_SIZE = 25.megabytes
  PAYEE_EMAIL_REQUIRED_ERROR = 'Payee email is required'.freeze

  def self_onboarding_alert(payee, onboarding_url, attachments: [], cc_emails: [])
    @payee = payee
    @onboarding_url = onboarding_url
    @payee_name = payee_display_name
    @company_name = @payee.payable.company&.name || 'Company'
    @email_type = :self_onboarding

    validate_attachments(attachments)
    raise ArgumentError, PAYEE_EMAIL_REQUIRED_ERROR if payee_email.blank?

    mail_obj = mail(
      to: payee_email,
      cc: cc_emails.presence,
      subject: "Action Required: Complete Your Onboarding - #{@company_name}"
    )
    add_attachments_to_mail(attachments, mail_obj)
  end

  def manual_onboarding_complete(payee, attachments: [], cc_emails: [])
    @payee = payee
    @payee_name = payee_display_name
    @company_name = @payee.payable.company&.name || 'Company'
    @email_type = :manual_onboarding

    validate_attachments(attachments)
    raise ArgumentError, PAYEE_EMAIL_REQUIRED_ERROR if payee_email.blank?

    mail_obj = mail(
      to: payee_email,
      cc: cc_emails.presence,
      subject: "Onboarding Complete - Welcome to #{@company_name}"
    )
    add_attachments_to_mail(attachments, mail_obj)
  end

  def custom_message(payee, subject, message, attachments: [], cc_emails: [])
    @payee = payee
    @custom_message = message
    @payee_name = payee_display_name
    @company_name = @payee.payable.company&.name || 'Company'
    @header_title = "Greenroom's Onboarding process"
    @email_type = :custom_message

    validate_attachments(attachments)
    raise ArgumentError, PAYEE_EMAIL_REQUIRED_ERROR if payee_email.blank?

    mail_obj = mail(
      to: payee_email,
      cc: cc_emails.presence,
      subject: subject
    )

    add_attachments_to_mail(attachments, mail_obj)

    mail_obj
  end

  private

  def payee_display_name
    case @payee.payable_type
    when 'CompanyMember'
      @payee.payable&.profile&.full_name || 'Team Member'
    when 'ExternalCompanyMember'
      @payee.payable&.business_profile&.company_name || 'Business Partner'
    else
      'Payee'
    end
  end

  def payee_email
    case @payee.payable_type
    when 'CompanyMember'
      @payee.payable&.profile&.email
    when 'ExternalCompanyMember'
      @payee.payable&.business_profile&.email
    else
      nil
    end
  end

  def validate_attachments(attachments)
    raise ArgumentError, "Too many attachments (max #{MAX_ATTACHMENTS})" if attachments.size > MAX_ATTACHMENTS

    total_size = 0
    attachments.each do |attachment|
      size = attachment.respond_to?(:size) ? attachment.size : File.size(attachment)
      raise ArgumentError, "Attachment too large (max #{MAX_ATTACHMENT_SIZE} bytes)" if size > MAX_ATTACHMENT_SIZE

      total_size += size
    end

    raise ArgumentError, "Total attachments too large (max #{MAX_TOTAL_SIZE} bytes)" if total_size > MAX_TOTAL_SIZE
  end

  def add_attachments_to_mail(attachments, mail_obj)
    # amazonq-ignore-next-line CWE-117: attachments.size is an integer, safe to log
    Rails.logger.info "Processing #{attachments.size} attachments"
    return if attachments.blank?

    attachments.each_with_index do |attachment, index|
      Rails.logger.info "Attachment #{index}: #{sanitize_for_log(attachment.inspect)}"
      process_attachment(attachment, mail_obj) if attachment.is_a?(Hash)
    end

    # amazonq-ignore-next-line CWE-117: attachments.size is an integer, safe to log
    Rails.logger.info "Final mail attachments count: #{mail_obj.attachments.size}"
  end

  def process_attachment(attachment, mail_obj)
    filename = attachment[:filename] || attachment['filename']
    # amazonq-ignore-next-line CWE-117: filename sanitized with sanitize_for_log before logging
    Rails.logger.info "Processing attachment: #{sanitize_for_log(filename.to_s)}"

    if attachment[:temp_path] && File.exist?(attachment[:temp_path])
      process_temp_file_attachment(attachment, filename, mail_obj)
    elsif attachment[:content] || attachment['content']
      process_direct_content_attachment(attachment, filename, mail_obj)
    end
  end

  def process_temp_file_attachment(attachment, filename, mail_obj)
    temp_path = File.expand_path(attachment[:temp_path])
    unless temp_path.start_with?(Rails.root.join('tmp').to_s)
      Rails.logger.error "Invalid temp path: #{sanitize_for_log(temp_path)}"
      return
    end
    # amazonq-ignore-next-line CWE-22: temp_path validated to be within Rails.root/tmp directory above
    content = File.read(temp_path)
    content_type = attachment[:content_type] || attachment['content_type']
    # amazonq-ignore-next-line CWE-117: content.size is integer, safe to log
    Rails.logger.info "Read #{content.size} bytes from temp file"

    safe_filename = File.basename(filename.to_s)
    mail_obj.attachments[safe_filename] = if content_type
                                            { mime_type: content_type, content: content }
                                          else
                                            content
                                          end

    # amazonq-ignore-next-line CWE-117: safe_filename sanitized, content.size is integer
    Rails.logger.info "Added attachment: #{sanitize_for_log(safe_filename)} (#{content.size} bytes)"
    begin
      # amazonq-ignore-next-line CWE-22: temp_path already validated to be within Rails.root/tmp directory
      File.delete(attachment[:temp_path])
    rescue Errno::ENOENT, Errno::EACCES => e
      Rails.logger.warn "Failed to delete temp file: #{sanitize_for_log(e.message)}"
    end
  end

  def process_direct_content_attachment(attachment, filename, mail_obj)
    content = attachment[:content] || attachment['content']
    content_type = attachment[:content_type] || attachment['content_type']

    return if content.blank?

    safe_filename = File.basename(filename.to_s)
    mail_obj.attachments[safe_filename] = if content_type
                                            { mime_type: content_type, content: content }
                                          else
                                            content
                                          end
    # amazonq-ignore-next-line CWE-117: safe_filename sanitized, content.size is integer
    Rails.logger.info "Added direct attachment: #{sanitize_for_log(safe_filename)} (#{content.size} bytes)"
  end

  def revocation_notice(recipient_email, original_subject, company_name)
    mail(
      to: recipient_email,
      subject: "REVOKED: #{original_subject}",
      body: "This email has been revoked by #{company_name}. Please disregard the previous message."
    )
  end
end
