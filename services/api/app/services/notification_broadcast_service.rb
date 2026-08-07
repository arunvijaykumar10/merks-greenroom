class NotificationBroadcastService
  def self.broadcast_to_super_admin(message:, payload: {})
    UserProfile.where(super_admin: true).find_each do |admin|
      notification_attrs = { message: message, company_id: payload[:company_id] }
      notification_attrs[:notification_type] = 'super_admin' if Notification.column_names.include?('notification_type')
      admin.notifications.create!(notification_attrs)
    end
    ActionCable.server.broadcast('notifications_super_admin',
                                 payload.merge(message: message, target_role: 'super_admin'))
  end

  def self.broadcast_to_company_admins(company:, message:, payload: {})
    UserProfile.joins(:company_members)
               .joins('JOIN access_roles ON company_members.access_role_id = access_roles.id')
               .where(company_members: { company: company })
               .where(access_roles: { role_type: 'admin' })
               .distinct
               .find_each do |admin|
                 notification_attrs = { message: message }
                 notification_attrs[:notification_type] = 'admin' if Notification.column_names.include?('notification_type')
                 notification_attrs[:company_id] = company.id if Notification.column_names.include?('company_id')
                 admin.notifications.create!(notification_attrs)
    end
    ActionCable.server.broadcast("notifications_company_#{company.id}_admin",
                                 payload.merge(message: message, target_role: 'admin'))
  end

  def self.broadcast_to_company_employees(company:, message:, payload: {})
    UserProfile.joins(:company_members)
               .joins('JOIN access_roles ON company_members.access_role_id = access_roles.id')
               .where(company_members: { company: company })
               .where(access_roles: { role_type: 'employee' })
               .where(super_admin: false)
               .distinct
               .find_each do |employee|
                 notification_attrs = { message: message }
                 notification_attrs[:notification_type] = 'employee' if Notification.column_names.include?('notification_type')
                 notification_attrs[:company_id] = company.id if Notification.column_names.include?('company_id')
                 employee.notifications.create!(notification_attrs)
    end
    ActionCable.server.broadcast("notifications_company_#{company.id}_employee",
                                 payload.merge(message: message, target_role: 'employee'))
  end

  def self.broadcast_to_user(user_id:, message:, payload: {})
    user = UserProfile.find(user_id)
    notification_attrs = { message: message }
    notification_attrs[:notification_type] = 'personal' if Notification.column_names.include?('notification_type')
    user.notifications.create!(notification_attrs)
    ActionCable.server.broadcast("notifications_user_#{user_id}",
                                 payload.merge(message: message, target_role: 'personal'))
  end

  def self.broadcast_company_status_update(company:, message:, payload: {})
    # Only broadcast to company admins (includes company owner if they're an admin)
    broadcast_to_company_admins(company: company, message: message, payload: payload)
  end
end
