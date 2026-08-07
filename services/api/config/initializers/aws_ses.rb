require 'aws-sdk-ses'

Aws.config.update({
                    region: ENV['AWS_REGION'] || 'us-east-2',
                    credentials: Aws::Credentials.new(ENV.fetch('AWS_ACCESS_KEY_ID', nil),
                                                      ENV.fetch('AWS_SECRET_ACCESS_KEY', nil))
                  })

ActionMailer::Base.delivery_method = :aws_ses
