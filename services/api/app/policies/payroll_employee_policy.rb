class PayrollEmployeePolicy < BasePayrollPolicy
  def show?
    admin? && record.payroll_run.company.in?(user.companies)
  end

  def create?
    admin? && record.payroll_run.company.in?(user.companies)
  end

  def update?
    admin? && record.payroll_run.company.in?(user.companies)
  end

  def destroy?
    admin? && record.payroll_run.company.in?(user.companies)
  end

  def recalculate?
    update?
  end

  def bulk_create?
    admin?
  end

  def bulk_destroy?
    admin?
  end
end
