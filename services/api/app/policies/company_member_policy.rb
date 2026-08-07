class CompanyMemberPolicy < CompanyScopedPolicy
  def company_admin?
    active_user? && (super_admin? || admin?)
  end

  def activate?
    active_user? && admin?
  end

  def deactivate?
    active_user? && admin?
  end

  def update?
    active_user? && admin?
  end

  class Scope < Scope
    def resolve
      if user&.super_admin?
        scope.all
      else
        scope.joins(:company).where(companies: { id: user.companies.ids })
      end
    end
  end
end
