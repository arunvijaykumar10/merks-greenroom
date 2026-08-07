class UnionSummaryPolicy < CompanyScopedPolicy
  attr_reader :user, :payroll_run

  def initialize(user, payroll_run)
    @user = user
    @payroll_run = payroll_run
  end

  def show?
    admin? || super_admin? ||
      user.has_role?(:payroll_manager, payroll_run.company) ||
      user.has_permission?(:view_union_summary)
  end

  class Scope < Scope
    def resolve
      if user.admin?
        scope.all
      else
        scope.joins(:company).where(company: { id: user.accessible_company_ids })
      end
    end
  end
end
