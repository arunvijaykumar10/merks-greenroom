# frozen_string_literal: true

class JwtService
  SECRET_KEY = Rails.application.credentials.jwt_secret_key || ENV.fetch('JWT_SECRET', nil)

  class << self
    def encode(payload, exp = 24.hours.from_now)
      payload[:exp] = exp.to_i
      JWT.encode(payload, SECRET_KEY, 'HS256')
    end

    def decode(token)
      return nil if token.blank?

      JWT.decode(token, SECRET_KEY, true, algorithm: 'HS256')[0]
    rescue JWT::DecodeError, JWT::ExpiredSignature => e
      Rails.logger.warn "JWT decode failed: #{e.message}"
      nil
    end
  end
end
