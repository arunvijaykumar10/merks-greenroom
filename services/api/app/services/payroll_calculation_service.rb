class PayrollCalculationService
  def self.calculate_net_pay(payroll_employee)
    # Single source of truth for net pay calculation
    gross_pay = payroll_employee.gross_base + payroll_employee.total_increments +
                payroll_employee.total_salary_adjustments + payroll_employee.total_allowances +
                payroll_employee.total_reimbursements
    total_deductions = payroll_employee.total_pre_tax_deductions + payroll_employee.total_post_tax_deductions
    gross_pay - total_deductions - payroll_employee.total_taxes
  end

  def self.calculate_base_net_pay(payroll_employee)
    # Base net pay before child trust deduction (used for child trust calculation)
    payroll_employee.gross_base + payroll_employee.total_increments +
      payroll_employee.total_salary_adjustments + payroll_employee.total_allowances +
      payroll_employee.total_reimbursements - payroll_employee.total_pre_tax_deductions -
      payroll_employee.total_post_tax_deductions - payroll_employee.total_taxes
  end

  def self.calculate_child_trust_deduction(payroll_employee)
    engagement = payroll_employee.payee.internal_payee_engagement
    return 0 unless engagement&.payee_child_trust_config

    trust_config = engagement.payee_child_trust_config
    return 0 unless trust_config.trust_percentage&.positive?

    # Child trust is calculated as percentage of base net pay (before child trust deduction)
    base_net_pay = calculate_base_net_pay(payroll_employee)
    (base_net_pay * trust_config.trust_percentage / 100).round(2)
  end

  def self.calculate_representative_fee(representative, payroll_employee)
    return 0 unless payroll_employee

    percentage = representative.fee_performance_percentage || representative.fee_rehearsal_percentage || 0
    AgentManagerCommissionService.calculate_fee(payroll_employee, percentage)
  end
end
