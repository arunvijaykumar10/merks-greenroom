# Be sure to restart your server when you modify this file.

# Avoid CORS issues when API is called from the frontend app.
# Handle Cross-Origin Resource Sharing (CORS) in order to accept cross-origin Ajax requests.

# Read more: https://github.com/cyu/rack-cors

Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins_env = ENV.fetch('API_CORS_ORIGINS', nil)
    cors_origins = if origins_env.present?
                     JSON.parse(origins_env)
                   else
                     ['http://localhost:5173']
                   end

    origins(*cors_origins)

    resource '*',
             headers: :any,
             methods: %i[get post put patch delete options head],
             expose: %w[Content-Type Content-Disposition Content-Length],
             credentials: true
  end
end
