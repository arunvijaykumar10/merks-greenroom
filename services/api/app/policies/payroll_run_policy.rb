class PayrollRunPolicy < BasePayrollPolicy
  def index?
    admin? || super_admin?
  end

  def show?
    admin? || super_admin?
  end

  def new?
    admin?
  end

  def create?
    admin?
  end

  def payees?
    admin?
  end

  def payroll_employees?
    admin?
  end

  def update?
    admin?
  end

  def destroy?
    admin?
  end

  def process?
    admin?
  end

  def add_third_party?
    admin?
  end

  def bulk?
    admin?
  end

  def submit_for_approval?
    admin?
  end

  def start_processing?
    super_admin?
  end

  def mark_as_paid?
    super_admin?
  end

  def mark_as_partially_paid?
    super_admin?
  end
end
