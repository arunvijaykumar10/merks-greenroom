class BusinessProfilePolicy < CompanyScopedPolicy
  def index?
    true # Allow all users to view business profiles
  end

  def show?
    true # Allow all users to view individual business profiles
  end

  def existing_user?
    user.present? && (super_admin? || admin?)
  end

  def create?
    user.present? && (super_admin? || admin?)
  end

  def update?
    user.present? && (super_admin? || admin?)
  end

  def destroy?
    user.present? && super_admin?
  end

  def permitted_attributes
    [:email, :company_name, :fein, {
      addresses_attributes: %i[id address_line_1 address_line_2 city state postal_code country _destroy]
    }]
  end

  class Scope < ApplicationPolicy::Scope
    include AuthorizationHelpers

    def resolve
      return scope.none if user.blank?

      if super_admin?
        # Super admin sees all business profiles
        scope.all
      elsif admin?
        return scope.none unless Current.company

        current_company_business_emails = Current.company.payees
                                                 .joins("LEFT JOIN external_company_members ON payees.payable_id = external_company_members.id AND payees.payable_type = 'ExternalCompanyMember'
                                                          LEFT JOIN business_profiles ON external_company_members.business_profile_id = business_profiles.id")
                                                 .pluck('business_profiles.email')
                                                 .compact

        company_business_ids = scope.joins(external_company_members: :company)
                                    .where(companies: { id: user.companies.ids })
                                    .ids

        potential_payee_ids = scope.where(discarded_at: nil)
                                   .where.not(email: current_company_business_emails)
                                   .ids

        scope.where(id: company_business_ids + potential_payee_ids)
      else
        scope.none
      end
    end

    private

    attr_reader :user, :scope

    def record
      nil
    end
  end
end
