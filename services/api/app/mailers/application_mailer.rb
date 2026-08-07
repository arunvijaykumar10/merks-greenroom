class ApplicationMailer < ActionMailer::Base
  default from: ENV.fetch('FROM_EMAIL', 'noreply@greenroom-dev.tabletoplabs.studio')
  layout 'mailer'

  before_action :log_email_attempt

  private

  def log_email_attempt
    Rails.logger.info "Preparing to send email: #{action_name}"
    Rails.logger.info "Delivery method: #{ActionMailer::Base.delivery_method}"
  end
end
