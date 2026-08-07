class UnionTransitionAcknowledgmentPolicy < CompanyScopedPolicy
  def index?
    admin?
  end

  def acknowledge?
    admin?
  end

  private

  def admin?
    user.admin?
  end
end
