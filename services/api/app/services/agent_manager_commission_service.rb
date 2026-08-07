class AgentManagerCommissionService
  def initialize(third_party)
    @third_party = third_party
  end

  # Single source of truth for agent/manager commission calculation
  # Calculates fee as percentage of (total_gross_wages - union_pretax_deductions)
  #
  # Can be called with:
  #   calculate_fee(employee, representative) - uses earning_code to determine percentage
  #   calculate_fee(employee, percentage, ...) - uses explicit percentage (backward compatible)
  def self.calculate_fee(employee, representative_or_percentage, gross_wages: nil, union_deductions: nil)
    return 0 unless employee && representative_or_percentage

    percentage = if representative_or_percentage.is_a?(Representative)
                   percentage_for_earning_code(representative_or_percentage, employee.selected_pay_rate&.earning_code)
                 else
                   representative_or_percentage
                 end

    return 0 unless percentage&.positive?

    # Use provided values or read from employee
    gross = gross_wages || employee.total_gross_wages
    union = union_deductions || employee.union_pretax_deductions

    commission_base = gross - union
    (commission_base * percentage / 100).round(2)
  end

  # Determine the correct fee percentage based on earning_code
  def self.percentage_for_earning_code(representative, earning_code)
    case earning_code
    when 'salary_performance' then representative.fee_performance_percentage
    when 'salary_rehearsal' then representative.fee_rehearsal_percentage
    else representative.fee_performance_percentage
    end
  end

  def recalculate_commission
    total_commission = 0

    @third_party.associated_employees.each do |employee|
      association = @third_party.payroll_employee_third_party_associations
                                .find_by(payroll_employee: employee)

      if association&.percentage
        commission = self.class.calculate_fee(employee, association.percentage)
        total_commission += commission
      end
    end

    @third_party.update_column(:amount, total_commission)
    total_commission
  end
end
