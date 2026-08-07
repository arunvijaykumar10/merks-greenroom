class CompanyCostCodeConfigPolicy < CompanyScopedPolicy
  def download_company?
    active_user? && admin?
  end

  def set_boilerplate?
    active_user? && admin?
  end

  def download_boilerplate?
    active_user? && (super_admin? || admin?)
  end
end
