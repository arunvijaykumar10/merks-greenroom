class CompanyChannel < ApplicationCable::Channel
  include LogSanitization

  def subscribed
    # Subscribe to company-specific notifications
    return reject unless params[:company_id].to_s.match?(/\A\d+\z/)

    company_id = params[:company_id].to_i
    if authorized_for_company?(company_id)
      stream_from "company_#{company_id}"
      Rails.logger.info "User subscribed to company_#{company_id} notifications"
    else
      reject
    end
  end

  def unsubscribed
    Rails.logger.info 'User unsubscribed from company notifications'
  end

  private

  def authorized_for_company?(company_id)
    # Check if current user has access to this company
    current_user&.companies&.exists?(id: company_id)
  end
end
