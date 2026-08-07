class PayrollComponentPolicy < BasePayrollPolicy
  def index?
    user.present? && can_access_payroll_run?
  end

  def show?
    user.present? && can_access_payroll_run?
  end

  def create?
    user.present? && can_modify_payroll? && payroll_run_editable?
  end

  def update?
    user.present? && can_modify_payroll? && payroll_run_editable?
  end

  def destroy?
    user.present? && can_modify_payroll? && payroll_run_editable?
  end

  def bulk?
    user.present? && can_modify_payroll?
  end
end
