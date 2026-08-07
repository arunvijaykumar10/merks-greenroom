module BulkOperations
  extend ActiveSupport::Concern

  private

  def render_bulk_response(results)
    status = results[:errors].empty? ? 'success' : 'partial_success'
    http_status = results[:errors].empty? ? :ok : :unprocessable_entity
    render json: { status: status, message: 'Bulk operations completed', data: results }, status: http_status
  end

  def format_errors(record)
    record.errors.full_messages.join(', ')
  end
end
