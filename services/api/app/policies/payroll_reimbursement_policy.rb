class PayrollReimbursementPolicy < PayrollComponentPolicy
  private

  def payroll_run
    return nil if record.is_a?(Class)

    @payroll_run ||= case record.reimbursable
                     when PayrollEmployee
                       record.reimbursable.payroll_run
                     when PayrollThirdParty
                       record.reimbursable.payroll_run
                     when PayrollOneTimePayee
                       record.reimbursable.payroll_run
                     else
                       nil
                     end
  end
end
