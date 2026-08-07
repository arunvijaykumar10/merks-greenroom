class CompanyPolicy < CompanyScopedPolicy
  def index?
    true
  end

  def show?
    super_admin? || company_member?
  end

  def update?
    active_user? && admin?
  end

  def create?
    active_user?
  end

  def suspend?
    active_user? && admin?
  end

  def activate?
    active_user? && admin?
  end

  def submit_for_review?
    active_user? && admin?
  end

  def show_configs?
    active_user? && (super_admin? || admin?)
  end

  def review_status?
    active_user? && (super_admin? || admin?)
  end

  def timeline?
    active_user? && admin?
  end

  def update_activation?
    active_user? && admin?
  end

  def sync_status?
    active_user? && admin?
  end

  def validate_fein?
    true
  end

  def resolve_union_transition?
    active_user? && admin?
  end

  def create_payee?
    active_user? && (super_admin? || admin?)
  end

  def index_approved?
    active_user? && super_admin?
  end

  def index_rejected?
    active_user? && super_admin?
  end

  def index_pending?
    active_user? && super_admin?
  end

  def approve?
    active_user? && super_admin?
  end

  def reject?
    active_user? && super_admin?
  end

  private

  def employee?
    company_member_with_role?('employee')
  end

  def company_member?
    record.company_members.where(active: true).exists?(profile: user)
  end

  # Override to work directly with record (company) instead of extract_company
  def company_member_with_role?(role_type)
    return false unless user && record

    record.company_members
          .joins(:access_role)
          .where(active: true)
          .exists?(profile: user, access_roles: { role_type: role_type })
  end

  class Scope < Scope
    def resolve
      if user&.super_admin?
        scope.all
      else
        scope.joins(company_members: :access_role)
             .where(company_members: { profile: user }, access_roles: { role_type: 'admin' })
      end
    end
  end
end
