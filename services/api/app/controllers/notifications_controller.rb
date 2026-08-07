class NotificationsController < ApplicationController
  include Pagy::Backend
  include SecureParams

  def index
    notifications = fetch_notifications.order(created_at: :desc)
    authorize notifications

    @pagy, @notifications = pagy(notifications, limit: 25)
    render :index
  end

  def mark_as_read
    id = validate_and_convert_id(:id)
    return unless id

    @notification = if current_user.super_admin?
                      Notification.find(id)
                    else
                      current_user.notifications.find(id)
                    end

    authorize @notification
    @notification.update(read_at: Time.current)
    render json: @notification
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def mark_all_as_read
    authorize current_user.notifications.build
    fetch_notifications.unread.update_all(read_at: Time.current)

    render json: { message: 'All notifications marked as read' }
  end

  private

  def fetch_notifications
    if current_user.super_admin?
      policy_scope(Notification.where(notification_type: 'super_admin'))
    else
      user_companies = current_user.company_members.includes(:access_role)
      role_types = user_companies.filter_map { |cm| cm.access_role&.role_type }.uniq
      company_ids = user_companies.map(&:company_id)

      policy_scope(
        current_user.notifications.where(
          notification_type: role_types + ['personal']
        ).or(
          current_user.notifications.where(company_id: company_ids)
        )
      )
    end
  end
end
