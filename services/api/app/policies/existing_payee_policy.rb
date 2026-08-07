# Policy for managing access to existing payees and representatives

# This policy controls which profiles can be selected when adding new payees
# or representatives to a company, ensuring proper access control and preventing
# conflicts with existing roles.
class ExistingPayeePolicy < ApplicationPolicy
  include AuthorizationHelpers

  # Allow admins to view existing payees
  def existing_payees?
    user.present? && admin?
  end

  # Allow admins to view existing representatives
  def existing_representatives?
    user.present? && admin?
  end

  # Only super admins can update business profiles
  def update?
    user.present? && user.super_admin?
  end

  # Allow admins to fetch selected profile data
  def fetch_profile?
    user.present? && admin?
  end

  class Scope < ApplicationPolicy::Scope
    include AuthorizationHelpers

    # Constants for database column references
    USER_PROFILES_EMAIL = 'user_profiles.email'.freeze
    BUSINESS_PROFILES_EMAIL = 'business_profiles.email'.freeze

    # SQL joins for user profiles through company members
    USER_PROFILE_JOIN = "LEFT JOIN company_members ON payees.payable_id = company_members.id AND payees.payable_type = 'CompanyMember'
                         LEFT JOIN user_profiles ON company_members.profile_id = user_profiles.id".freeze

    # SQL joins for user profiles through external company members
    EXTERNAL_USER_PROFILE_JOIN = "LEFT JOIN external_company_members ON payees.payable_id = external_company_members.id AND payees.payable_type = 'ExternalCompanyMember'
                                  LEFT JOIN user_profiles ON external_company_members.user_profile_id = user_profiles.id".freeze

    # SQL joins for business profiles through external company members
    BUSINESS_PROFILE_JOIN = "LEFT JOIN external_company_members ON payees.payable_id = external_company_members.id AND payees.payable_type = 'ExternalCompanyMember'
                             LEFT JOIN business_profiles ON external_company_members.business_profile_id = business_profiles.id".freeze

    # Returns user profiles available for selection as existing payees
    #
    # Excludes:
    # - Super admins
    # - All Admin Users
    # - Current Company Payees
    # - No Representatives
    #
    # Includes:
    # - Other companies payees (from current user and other users)
    def resolve_user_profiles
      return UserProfile.none unless user.present? && admin?

      excluded_emails = (get_admin_emails + get_current_company_all_payee_emails + get_current_company_business_emails).uniq
      UserProfile.where(active: true, super_admin: false)
                 .where.not(email: excluded_emails)
    end

    def resolve_business_profiles
      return BusinessProfile.none unless user.present? && admin?

      excluded_emails = (get_current_company_business_emails + get_current_company_all_payee_emails).uniq
      BusinessProfile.where(discarded_at: nil)
                     .where.not(email: excluded_emails)
    end

    # Returns user profiles available for selection as representatives
    #
    # Excludes:
    # - Super admins
    # - All Admin Users
    #
    # Includes:
    # - All payees (Current and other companies' payees) with is_rep attribute
    def resolve_representative_user_profiles
      return UserProfile.none unless user.present? && admin?

      excluded_emails = (get_admin_emails + get_current_company_payee_emails_except_reps + get_current_company_member_emails).uniq
      UserProfile.where(active: true, super_admin: false)
                 .where.not(email: excluded_emails)
    end

    def resolve_representative_business_profiles
      return BusinessProfile.none unless user.present? && admin?

      excluded_emails = (get_current_company_payee_emails_except_reps + get_current_company_external_member_emails).uniq
      BusinessProfile.where(discarded_at: nil)
                     .where.not(email: excluded_emails)
    end

    # Fetch user profile data for selected profile
    def resolve_user_profile(profile_id)
      return UserProfile.none unless user.present? && admin?
      return UserProfile.none if profile_id.blank?

      UserProfile.find_by(id: profile_id)
    end

    # Fetch business profile data for selected profile
    def resolve_business_profile(profile_id)
      return BusinessProfile.none unless user.present? && admin?
      return BusinessProfile.none if profile_id.blank?

      BusinessProfile.find_by(id: profile_id)
    end

    private

    # Get emails of current company's all payees (including loanout user profiles)
    def get_current_company_all_payee_emails
      user_payee_emails = Current.company.payees
                                 .joins(USER_PROFILE_JOIN)
                                 .pluck(USER_PROFILES_EMAIL)
                                 .compact

      # Get user profile emails from external company members (all payee types)
      external_user_emails = Current.company.payees
                                    .joins(EXTERNAL_USER_PROFILE_JOIN)
                                    .pluck(USER_PROFILES_EMAIL)
                                    .compact

      # Get business profile emails from external company members (all payee types)
      external_business_emails = Current.company.payees
                                        .joins(BUSINESS_PROFILE_JOIN)
                                        .pluck(BUSINESS_PROFILES_EMAIL)
                                        .compact

      (user_payee_emails + external_user_emails + external_business_emails).uniq
    end

    # Get emails of current company's business payees
    def get_current_company_business_emails
      Current.company.payees.joins(BUSINESS_PROFILE_JOIN).pluck(BUSINESS_PROFILES_EMAIL).compact
    end

    # Get emails of all admin users
    def get_admin_emails
      UserProfile.joins(company_members: :access_role)
                 .where(access_roles: { role_type: 'admin' })
                 .pluck(:email)
    end

    # Get emails of current company's payees except those with is_rep true
    def get_current_company_payee_emails_except_reps
      Current.company.payees
             .where.not(is_rep: true)
             .joins(BUSINESS_PROFILE_JOIN)
             .pluck(BUSINESS_PROFILES_EMAIL)
             .compact.uniq
    end

    # Get current company member emails (for CompanyMember profiles)
    def get_current_company_member_emails
      Current.company.company_members
             .joins(:profile)
             .pluck(USER_PROFILES_EMAIL)
             .compact
    end

    # Get current company external member emails (for ExternalCompanyMember business profiles)
    def get_current_company_external_member_emails
      Current.company.external_company_members
             .joins(:business_profile)
             .pluck(BUSINESS_PROFILES_EMAIL)
             .compact
    end

    # Get current company primary contact email
    def get_current_company_primary_contact_email
      Current.company.external_company_members
             .joins(business_profile: :primary_contact)
             .pluck(USER_PROFILES_EMAIL)
             .compact
             .uniq
    end

    # Get all existing profile emails (UserProfile + BusinessProfile)
    def get_all_existing_profile_emails
      user_emails = UserProfile.where(active: true).pluck(:email)
      business_emails = BusinessProfile.where(discarded_at: nil).pluck(:email)
      (user_emails + business_emails).uniq
    end

    # Check if current user is an admin for the current company
    def admin?
      return false unless user && Current.company

      Current.company.company_members
             .joins(:access_role)
             .where(active: true)
             .exists?(profile: user, access_roles: { role_type: 'admin' })
    end
  end
end
