class NotificationsChannel < ApplicationCable::Channel
  def subscribed
    # Subscribe to general notifications
    stream_from 'notifications'

    # Subscribe to role-specific notifications
    if current_user.super_admin?
      stream_from 'notifications_super_admin'
    else
      # Subscribe to both admin and employee notifications for companies where user belongs
      current_user.company_members.includes(:access_role, :company).find_each do |membership|
        company_id = membership.company.id
        role_type = membership.access_role.role_type

        if role_type == 'admin'
          stream_from "notifications_company_#{company_id}_admin"
        else
          stream_from "notifications_company_#{company_id}_employee"
        end
      end
    end

    # Subscribe to user-specific notifications
    stream_from "notifications_user_#{current_user.id}"

    logger.info "User #{current_user.id} subscribed to notifications"
  end

  def unsubscribed
    logger.info "User #{current_user.id} unsubscribed from notifications"
  end
end
