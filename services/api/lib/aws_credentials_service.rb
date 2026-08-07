class AwsCredentialsService
  def self.get_credentials
    if ENV.fetch('AWS_ACCESS_KEY_ID').present?
      Rails.logger.info 'Using provided AWS access key credentials'
      Aws::Credentials.new(ENV.fetch('AWS_ACCESS_KEY_ID'), ENV.fetch('AWS_SECRET_ACCESS_KEY', nil))
    else
      begin
        Rails.logger.info 'Attempting to use ECS credentials'
        Aws::ECSCredentials.new
      rescue StandardError => e
        Rails.logger.error "AWS credentials not available: #{e.message}"
        raise StandardError, 'AWS credentials not configured'
      end
    end
  end
end
