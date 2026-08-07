class NotificationPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      scope
    end
  end

  def index?
    true
  end

  def mark_as_read?
    user.super_admin? || record.user_profile == user
  end

  def mark_all_as_read?
    true
  end
end
