class WorkLocationPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      if user.super_admin?
        scope.all
      else
        company_work_location_ids = user.companies.pluck(:work_location_ids).flatten.uniq
        scope.where(id: company_work_location_ids)
      end
    end
  end

  def index?
    user.present?
  end

  def show?
    return true if user.super_admin?
    return false if user.blank?

    company_work_location_ids = user.companies.pluck(:work_location_ids).flatten.uniq
    company_work_location_ids.include?(record.id)
  end
end
