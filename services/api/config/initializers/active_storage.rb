# Configure Active Storage S3 service to use ECS credentials
Rails.application.config.after_initialize do
  if ENV.fetch('ECS_CONTAINER_METADATA_URI_V4', nil).present? && ENV.fetch('AWS_ACCESS_KEY_ID', nil).blank?
    # Patch the existing S3 service to use ECS credentials
    service = ActiveStorage::Blob.service
    if service.is_a?(ActiveStorage::Service::S3Service)
      credentials = Aws::ECSCredentials.new
      region = ENV.fetch('AWS_REGION', 'us-east-2')

      # Create new S3 client and resource with ECS credentials
      s3_client = Aws::S3::Client.new(region: region, credentials: credentials)
      s3_resource = Aws::S3::Resource.new(client: s3_client)

      # Replace both client and resource in the service
      service.instance_variable_set(:@client, s3_client)
      service.instance_variable_set(:@bucket, s3_resource.bucket(service.bucket.name))
    end
  end
end
