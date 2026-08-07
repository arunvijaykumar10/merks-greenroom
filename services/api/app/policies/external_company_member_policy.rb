class ExternalCompanyMemberPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      if user.super_admin?
        scope.all
      else
        scope.joins(:company).where(companies: { id: user.companies.ids })
      end
    end
  end

  def show?
    authorized_for_company?
  end

  def create?
    authorized_for_company?
  end

  def update?
    authorized_for_company?
  end

  def destroy?
    authorized_for_company?
  end

  private

  def authorized_for_company?
    user.super_admin? || user.companies.include?(record.company)
  end
end
