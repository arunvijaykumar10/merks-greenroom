# frozen_string_literal: true

module ErrorHandler
  extend ActiveSupport::Concern

  included do
    rescue_from ActiveRecord::RecordNotFound, with: :record_not_found
    rescue_from ActiveRecord::RecordInvalid, with: :record_invalid
    rescue_from ActionController::ParameterMissing, with: :parameter_missing
    rescue_from StandardError, with: :internal_server_error if Rails.env.production?
  end

  private

  def record_not_found(exception)
    render json: {
      error: 'Record not found',
      message: exception.message
    }, status: :not_found
  end

  def record_invalid(exception)
    render json: {
      error: 'Validation failed',
      message: exception.message,
      details: exception.record.errors.messages
    }, status: :unprocessable_content
  end

  def parameter_missing(exception)
    render json: {
      error: 'Missing parameter',
      message: exception.message,
      param: exception.param
    }, status: :bad_request
  end

  def internal_server_error(exception)
    Rails.logger.error("Internal Server Error: #{exception.class} - #{exception.message}")
    Rails.logger.error(exception.backtrace.join("\n"))

    Sentry.capture_exception(exception) if defined?(Sentry)

    render json: {
      error: 'Internal server error',
      message: Rails.env.production? ? 'An unexpected error occurred' : exception.message
    }, status: :internal_server_error
  end
end
