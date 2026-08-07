class CompanyReviewPolicy < CompanyScopedPolicy
  def index?
    active_user? && super_admin?
  end

  def show?
    active_user? && super_admin?
  end

  def update?
    active_user? && super_admin?
  end

  def approve?
    active_user? && super_admin?
  end

  def start_review?
    active_user? && super_admin?
  end

  def request_changes?
    active_user? && super_admin?
  end

  class Scope < Scope
    def resolve
      if user&.super_admin?
        scope.all
      else
        scope.none
      end
    end
  end
end
