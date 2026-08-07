# frozen_string_literal: true

module OnboardingValidationStrategy
  class Contractor < Base
    def complete?
      business_entity? ? business_profile_complete? : user_profile_complete?
    end

    def incomplete_reasons
      business_entity? ? business_profile_reasons : user_profile_reasons
    end

    private

    def business_entity? = payee.payable.instance_of?(::ExternalCompanyMember)

    def business_profile_complete?
      [
        payee.payable&.mandatory_fields?,
        tax_profiles_submitted?,
        payment_configured?,
        w9_uploaded?,
        direct_deposit_authorized?,
        has_work_location?,
        has_start_date?
      ].all?
    end

    def user_profile_complete?
      [
        payee.payable.is_a?(CompanyMember),
        payee.payable&.profile&.mandatory_fields?,
        payment_configured?,
        tax_profiles_submitted?,
        w9_uploaded?,
        direct_deposit_authorized?,
        has_work_location?,
        has_start_date?
      ].all?
    end

    def business_profile_reasons
      reasons = []
      reasons << 'Missing mandatory business fields' unless payee.payable&.mandatory_fields?
      reasons << 'Tax profiles not submitted' unless tax_profiles_submitted?
      reasons << 'Payment not configured' unless payment_configured?
      reasons << 'W-9 form not uploaded' unless w9_uploaded?
      reasons << 'Direct deposit not authorized' unless direct_deposit_authorized?
      reasons << 'Work location not set' unless has_work_location?
      reasons << 'Start date not set' unless has_start_date?
      reasons
    end

    def user_profile_reasons
      reasons = []
      reasons << 'Not a company member' unless payee.payable.is_a?(CompanyMember)
      reasons << 'Missing mandatory profile fields' unless payee.payable&.profile&.mandatory_fields?
      reasons << 'Payment not configured' unless payment_configured?
      reasons << 'Tax profiles not submitted' unless tax_profiles_submitted?
      reasons << 'W-9 form not uploaded' unless w9_uploaded?
      reasons << 'Direct deposit not authorized' unless direct_deposit_authorized?
      reasons << 'Work location not set' unless has_work_location?
      reasons << 'Start date not set' unless has_start_date?
      reasons
    end

    def w9_uploaded? = payee.document?('w9_form')
  end
end
