module PayrollPerformance
  extend ActiveSupport::Concern

  private

  def optimized_payroll_employees_query(payroll_run)
    payroll_run.payroll_employees
               .includes(
                 :payroll_line_items,
                 :payroll_increments,
                 :payroll_deductions,
                 :payroll_allowances,
                 :payroll_reimbursements,
                 :payroll_salary_adjustments,
                 payee: {
                   internal_payee_engagement: [
                     :payee_pay_rates,
                     :payee_adjustments,
                     { payee_union_config: :union }
                   ]
                 }
               )
  end

  def cached_salary_adjustment_categories
    SalaryAdjustmentCategory.select(:id, :name, :category_type).to_a
  end

  def batch_process_payroll_employees(payroll_employees, batch_size: 50, &)
    payroll_employees.find_in_batches(batch_size: batch_size, &)
  end

  def sanitize_for_log(input)
    ERB::Util.html_escape(input.to_s.gsub(/[\r\n]/, ' ').strip)
  end
end
