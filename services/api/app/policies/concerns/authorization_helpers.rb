module AuthorizationHelpers
  def active_user?
    user&.active? || false
  end

  def super_admin?
    user&.super_admin? || false
  end

  def admin?
    company_member_with_role?('admin')
  end

  def employee?
    company_member_with_role?('employee')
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
end
