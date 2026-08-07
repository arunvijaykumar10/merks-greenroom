class PayeePolicy < CompanyScopedPolicy
  def index?
    true
  end

  def show?
    super_admin? || company_member?
  end

  def update?
    admin?
  end

  def create?
    admin?
  end

  def send_manual_onboarding_complete?
    admin?
  end

  def send_custom_message?
    admin?
  end

  def export_pdf?
    show?
  end

  def employees?
    admin?
  end

  def third_parties?
    admin?
  end

  private

  def employee?
    company_member_with_role?('employee')
  end

  def company_member?
    return false unless user && record

    company = extract_payee_company
    return false unless company

    company.company_members.where(active: true).exists?(profile: user)
  end

  # Override extract_company for payee-specific logic
  def extract_company
    return Current.company unless record

    extract_payee_company || Current.company
  end

  def extract_payee_company
    return nil unless record.respond_to?(:payable_type) && record.payable_type

    case record.payable_type
    when 'CompanyMember', 'ExternalCompanyMember'
      record.payable&.company
    else
      nil
    end
  end

  class Scope < Scope
    def resolve
      scope.all
    end
  end
end
