# frozen_string_literal: true

module ApiResponder
  extend ActiveSupport::Concern

  def render_success(data = nil, message: nil, status: :ok, **options)
    response = { success: true }
    response[:message] = message if message
    response[:data] = data if data

    render json: response.merge(options), status: status
  end

  def render_error(message, errors: nil, status: :unprocessable_entity, **options)
    response = { success: false, error: message }
    response[:errors] = errors if errors

    render json: response.merge(options), status: status
  end

  def render_created(resource, message: 'Created successfully', **)
    render_success(resource, message: message, status: :created, **)
  end

  def render_updated(resource, message: 'Updated successfully', **)
    render_success(resource, message: message, status: :ok, **)
  end

  def render_deleted(message: 'Deleted successfully', **)
    render_success(message: message, status: :ok, **)
  end
end
