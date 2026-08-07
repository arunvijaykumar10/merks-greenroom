module PayrollAccessHelpers
  def can_access_payroll_run?
    return true if record.is_a?(Class)

    PayrollRunPolicy.new(user, payroll_run).show?
  end

  def can_modify_payroll?
    admin?
  end

  def payroll_run_editable?
    payroll_run&.draft? || payroll_run&.submitted?
  end
end
