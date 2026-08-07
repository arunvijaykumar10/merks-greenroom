class TaxFilingPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      scope.joins(:company).where(companies: { id: user.companies.ids })
    end
  end

  def index?
    admin? || user&.super_admin?
  end

  def create?
    admin?
  end

  def show?
    admin? || user&.super_admin?
  end

  def upsert?
    admin?
  end

  def destroy?
    admin?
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
end
