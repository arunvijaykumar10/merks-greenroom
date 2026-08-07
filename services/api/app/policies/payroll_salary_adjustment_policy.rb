class PayrollSalaryAdjustmentPolicy < PayrollComponentPolicy
  private

  def payroll_run
    @payroll_run ||= record.payroll_employee.payroll_run
  end
end
