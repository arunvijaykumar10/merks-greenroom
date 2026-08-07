require_relative '../../lib/cognito_service'
require_relative '../../lib/aws_credentials_service'

user_pool_id = ENV.fetch('COGNITO_USER_POOL_ID', nil)
region = ENV.fetch('AWS_REGION', nil)
credentials = AwsCredentialsService.get_credentials

Rails.logger.error 'Cognito: AWS credentials are nil - authentication will fail' if credentials.nil?

Rails.application.config.cognito = CognitoService.new(user_pool_id: user_pool_id, credentials: credentials,
                                                      region: region)
