module ApplicationCable
  class Connection < ActionCable::Connection::Base
    identified_by :current_user

    def connect
      self.current_user = find_verified_user
    end

    private

    def find_verified_user
      token = extract_token
      return reject_unauthorized_connection unless token

      subject = parse_subject_from_token(token)
      return reject_unauthorized_connection unless subject

      email = Rails.application.config.cognito.get_email_from_sub(subject)
      user = UserProfile.find_by(email: email, active: true)
      return reject_unauthorized_connection unless user

      Rails.logger.info "WebSocket connected for user: #{user.id}"
      user
    rescue StandardError => e
      Rails.logger.error "WebSocket auth error: #{e.message.gsub(/[\r\n]/, ' ')}"
      reject_unauthorized_connection
    end

    def extract_token
      request.params['token'] || request.headers['Authorization']&.split&.last
    end

    def parse_subject_from_token(token)
      decoded_token = Rails.application.config.cognito.decode_token(token)
      decoded_token[0]['sub']
    rescue StandardError => e
      Rails.logger.warn "Invalid JWT token: #{e.message.gsub(/[\r\n]/, ' ')}"
      nil
    end
  end
end
