class UserProfilePolicy < ApplicationPolicy
  def index?
    user.present? && (user.super_admin? || admin?)
  end

  def show?
    user.present? && user.admin?
  end

  def existing_user?
    user.present? && user.admin?
  end

  def update?
    user.present? && (user.super_admin? || admin? || user == record)
  end

  def me?
    user.active?
  end

  def all_payees?
    user.present? && (user.super_admin? || user.admin?)
  end

  def all_payroll_runs?
    user.active?
  end

  def create?
    user.present? && (user.super_admin? || admin?)
  end

  def permitted_attributes
    base_attributes = %i[first_name last_name phone_no email dob]

    # Only existing super admin can set super_admin to true
    base_attributes << :super_admin if user.present? && user.super_admin?

    # Active status management based on user role
    base_attributes << :active if can_manage_active_status?

    base_attributes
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

  def can_manage_active_status?
    return false if user.blank?

    # Super admin can manage anyone's active status
    return true if user.super_admin?

    # Admin can manage non-super-admin users' active status
    return true if user.admin? && !record.super_admin?

    # Users can manage their own active status
    user == record
  end

  class Scope < ApplicationPolicy::Scope
    def resolve
      return scope.none if user.blank?

      if user.super_admin?
        # Super admin sees only other super admins
        scope.where(super_admin: true)
      elsif user.admin?
        # Admin sees:
        # 1. Other admins in their companies
        # 2. Non-admin, non-super-admin users (potential payees)
        admin_user_ids = scope.joins(company_members: %i[company access_role])
                              .where(super_admin: false, access_roles: { role_type: 'admin' })
                              .where(companies: { id: user.companies.ids })
                              .ids

        potential_payee_ids = scope.where(super_admin: false)
                                   .where.not(id: scope.joins(company_members: :access_role)
                                                    .where(access_roles: { role_type: 'admin' })
                                                    .select(:id))
                                   .ids

        scope.where(id: admin_user_ids + potential_payee_ids)
      else
        scope.none
      end
    end
  end
end
