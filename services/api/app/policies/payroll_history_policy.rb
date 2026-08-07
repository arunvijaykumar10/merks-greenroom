class PayrollHistoryPolicy < CompanyScopedPolicy
  def index?
    return false unless user

    active_user? && (super_admin? || admin?)
  end

  def all_payroll_runs?
    return false unless user

    user.super_admin?
  end
end
