class AuditLogPolicy < ApplicationPolicy
  def index?
    user&.active? && user.super_admin?
  end

  def show?
    user&.active? && user.super_admin?
  end

  class Scope < Scope
    def resolve
      if user&.super_admin?
        scope.all
      else
        scope.none
      end
    end
  end
end
