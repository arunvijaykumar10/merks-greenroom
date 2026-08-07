# frozen_string_literal: true

module PayrollCalculationStrategy
  class Base
    def initialize(payroll_employee)
      @payroll_employee = payroll_employee
    end

    def calculate_gross_pay
      raise NotImplementedError
    end

    def calculate_net_pay
      gross_pay - total_deductions - taxes
    end

    def calculate_base_net_pay
      gross_pay - pre_tax_deductions - post_tax_deductions - taxes
    end

    protected

    attr_reader :payroll_employee

    def gross_pay = calculate_gross_pay
    def total_deductions = pre_tax_deductions + post_tax_deductions
    def pre_tax_deductions = payroll_employee.total_pre_tax_deductions
    def post_tax_deductions = payroll_employee.total_post_tax_deductions
    def taxes = payroll_employee.total_taxes
  end

  class Regular < Base
    def calculate_gross_pay
      base_pay + increments + adjustments + allowances + reimbursements
    end

    private

    def base_pay = payroll_employee.gross_base
    def increments = payroll_employee.total_increments
    def adjustments = payroll_employee.total_salary_adjustments
    def allowances = payroll_employee.total_allowances
    def reimbursements = payroll_employee.total_reimbursements
  end

  class Bonus < Base
    def calculate_gross_pay
      payroll_employee.bonus_amount + allowances
    end

    private

    def allowances = payroll_employee.total_allowances
  end

  class OffCycle < Base
    def calculate_gross_pay
      payroll_employee.adjustment_amount
    end
  end

  def self.for(payroll_employee)
    case payroll_employee.payroll_run&.payroll_type
    when 'bonus' then Bonus.new(payroll_employee)
    when 'off_cycle' then OffCycle.new(payroll_employee)
    else Regular.new(payroll_employee)
    end
  end
end
