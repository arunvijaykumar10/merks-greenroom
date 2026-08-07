class PayrollOneTimePayeePolicy < BasePayrollPolicy
  def index?
    user.super_admin? || admin?
  end

  def show?
    user.super_admin? || admin?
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

  def bulk?
    admin?
  end

  class Scope < Scope
    def resolve
      if user.super_admin?
        scope.all
      elsif user.admin?
        scope.joins(payroll_run: :company)
             .where(companies: { id: user.companies.ids })
      else
        scope.none
      end
    end
  end
end
