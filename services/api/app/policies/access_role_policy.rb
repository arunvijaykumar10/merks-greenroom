class AccessRolePolicy < CompanyScopedPolicy
  def index?
    active_user? && (super_admin? || admin?)
  end

  def show?
    active_user? && (super_admin? || admin?)
  end

  class Scope < Scope
    def resolve
      scope
    end
  end
end
