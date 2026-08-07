require_relative '../../lib/aws_credentials_service'
require 'aws-sdk-ses'

region = ENV.fetch('AWS_REGION', nil)
credentials = AwsCredentialsService.get_credentials

Rails.logger.error 'SES: AWS credentials are nil - email delivery will fail' if credentials.nil?

module Mail
  class SES
    def initialize(options = {})
      @region = options[:region]
      @credentials = options[:credentials]
    end

    def deliver!(mail)
      ses = Aws::SES::Client.new(
        region: @region,
        credentials: @credentials
      )

      ses.send_raw_email(
        raw_message: {
          data: mail.to_s
        }
      )
    end
  end
end

ActionMailer::Base.add_delivery_method :aws_ses, Mail::SES,
                                       region: region,
                                       credentials: credentials
