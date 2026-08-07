class BasePayrollPolicy < CompanyScopedPolicy
  include PayrollAccessHelpers

  def bulk?
    admin?
  end

  class Scope < Scope
    def resolve
      if user.super_admin?
        scope.all
      elsif user.admin?
        scope.joins(:company)
             .where(companies: { id: user.companies.ids })
      else
        scope.none
      end
    end
  end
end
