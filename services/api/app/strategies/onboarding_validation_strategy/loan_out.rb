# frozen_string_literal: true

module OnboardingValidationStrategy
  class LoanOut < Base
    def complete?
      required_checks.all?(&:itself)
    end

    def incomplete_reasons
      reasons = []
      reasons << 'Missing engagement details' unless engagement_configured?
      reasons << 'Missing mandatory business fields' unless mandatory_fields?
      reasons << 'Tax profiles not submitted' unless tax_profiles_submitted?
      reasons << 'Payment not configured' unless payment_configured?
      reasons << 'W-9 form not uploaded' unless w9_uploaded?
      reasons << 'Direct deposit not authorized' unless direct_deposit_authorized?
      reasons << 'Work location not set' unless has_work_location?
      reasons << 'Start date not set' unless has_start_date?
      reasons << 'Missing user profile fields' unless user_profile_configured?
      reasons
    end

    private

    def required_checks
      [
        engagement_configured?,
        mandatory_fields?,
        tax_profiles_submitted?,
        payment_configured?,
        w9_uploaded?,
        direct_deposit_authorized?,
        has_work_location?,
        has_start_date?,
        user_profile_configured?
      ]
    end

    def engagement_configured? = payee.internal_payee_engagement&.mandatory_fields?
    def mandatory_fields? = payee.payable&.mandatory_fields?
    def w9_uploaded? = payee.document?('w9_form')
    def user_profile_configured? = payee.payable&.user_profile&.mandatory_fields?
  end
end
