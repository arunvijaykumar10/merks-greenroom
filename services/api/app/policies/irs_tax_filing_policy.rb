class IrsTaxFilingPolicy < CompanyScopedPolicy
  class Scope < Scope
    def resolve
      scope.joins(:company).where(companies: { id: user.companies.ids })
    end
  end

  def index?
    admin? || super_admin?
  end
end
