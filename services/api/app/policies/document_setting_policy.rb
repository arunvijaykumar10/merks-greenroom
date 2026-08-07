class DocumentSettingPolicy < CompanyScopedPolicy
  class Scope < Scope
    def resolve
      scope.where(company: Current.company)
    end
  end

  def index?
    admin? || super_admin?
  end

  def show?
    admin? || super_admin?
  end

  def create?
    admin?
  end

  def update?
    admin?
  end

  def destroy?
    admin?
  end
end
