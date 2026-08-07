class PayrollLineItemPolicy < CompanyScopedPolicy
  class Scope < Scope
    def resolve
      if user.super_admin?
        scope.all
      elsif user.admin?
        company_ids = user.companies.ids

        scope.joins(
          "LEFT JOIN payroll_employees ON payroll_line_items.payrollable_type = 'PayrollEmployee' AND payroll_line_items.payrollable_id = payroll_employees.id"
        ).joins(
          "LEFT JOIN payroll_third_parties ON payroll_line_items.payrollable_type = 'PayrollThirdParty' AND payroll_line_items.payrollable_id = payroll_third_parties.id"
        ).joins(
          "LEFT JOIN payroll_one_time_payees ON payroll_line_items.payrollable_type = 'PayrollOneTimePayee' AND payroll_line_items.payrollable_id = payroll_one_time_payees.id"
        ).joins(
          'LEFT JOIN payroll_runs pr1 ON payroll_employees.payroll_run_id = pr1.id'
        ).joins(
          'LEFT JOIN payroll_runs pr2 ON payroll_third_parties.payroll_run_id = pr2.id'
        ).joins(
          'LEFT JOIN payroll_runs pr3 ON payroll_one_time_payees.payroll_run_id = pr3.id'
        ).joins(
          'LEFT JOIN companies c1 ON pr1.company_id = c1.id'
        ).joins(
          'LEFT JOIN companies c2 ON pr2.company_id = c2.id'
        ).joins(
          'LEFT JOIN companies c3 ON pr3.company_id = c3.id'
        ).where(
          'c1.id IN (?) OR c2.id IN (?) OR c3.id IN (?)',
          company_ids, company_ids, company_ids
        )
      else
        scope.none
      end
    end
  end

  def show?
    user.super_admin? || admin?
  end

  def create?
    user.super_admin? || admin?
  end

  def update?
    user.super_admin? || admin?
  end

  def destroy?
    user.super_admin? || admin?
  end

  def populate_data?
    user.super_admin? || admin?
  end

  def update_paid_status?
    user.super_admin?
  end
end
