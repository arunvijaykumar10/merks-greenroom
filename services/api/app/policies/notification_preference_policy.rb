class NotificationPreferencePolicy < ApplicationPolicy
  def show?
    user == record.user_profile
  end

  def update?
    user == record.user_profile
  end

  def permitted_attributes
    [:settings]
  end
end
