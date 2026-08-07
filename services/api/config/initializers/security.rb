# Security configuration for Rails application

# Prevent host header injection
Rails.application.configure do
  config.hosts = [
    /.*\.greenroom\.tabletoplabs\.studio/,
    /.*\.greenroom-dev\.tabletoplabs\.studio/,
    'localhost',
    '127.0.0.1',
    '::1'
  ]

  # Allow ECS health checks
  config.host_authorization = {
    exclude: lambda { |request|
      ['/up', '/health'].include?(request.path)
    }
  }
end

# Configure secure headers
Rails.application.config.force_ssl = Rails.env.production?

# Prevent information disclosure in error pages
Rails.application.configure do
  config.consider_all_requests_local = false if Rails.env.production?
end
