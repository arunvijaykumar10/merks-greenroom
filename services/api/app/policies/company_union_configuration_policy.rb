class CompanyUnionConfigurationPolicy < ApplicationPolicy
  include AuthorizationHelpers

  def index?
    active_user? && (super_admin? || admin?)
  end

  def show?
    active_user? && (super_admin? || admin?)
  end

  def create?
    active_user? && (super_admin? || admin?)
  end

  def update?
    active_user? && (super_admin? || admin?)
  end

  def destroy?
    active_user? && (super_admin? || admin?)
  end

  class Scope < Scope
    def resolve
      scope
    end
  end
end
