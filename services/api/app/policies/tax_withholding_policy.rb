class TaxWithholdingPolicy < ApplicationPolicy
  def index?
    user.super_admin? || admin?
  end

  private

  def admin?
    company_member_with_role?('admin')
  end

  def company_member_with_role?(role_type)
    company = extract_company
    return false unless user && company

    company.company_members
           .joins(:access_role)
           .where(active: true)
           .exists?(profile: user, access_roles: { role_type: role_type })
  end

  def extract_company
    return Current.company unless record

    record.respond_to?(:company) ? record.company : Current.company
  end

  class Scope < Scope
    def resolve
      if user.super_admin?
        scope.all
      elsif user.admin?
        company_ids = user.companies.ids
        payroll_run_ids = PayrollRun.where(company_id: company_ids).ids
        payroll_employee_ids = PayrollEmployee.where(payroll_run_id: payroll_run_ids).ids
        line_item_ids = PayrollLineItem.where(payrollable_type: 'PayrollEmployee',
                                              payrollable_id: payroll_employee_ids).ids
        scope.where(payroll_line_item_id: line_item_ids)
      else
        scope.none
      end
    end
  end
end
