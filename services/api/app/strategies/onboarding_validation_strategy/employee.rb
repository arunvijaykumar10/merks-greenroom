# frozen_string_literal: true

module OnboardingValidationStrategy
  class Employee < Base
    def complete?
      required_checks.all?(&:itself)
    end

    def incomplete_reasons
      reasons = []
      reasons << 'Missing company member profile' unless company_member?
      reasons << 'Missing mandatory profile fields' unless mandatory_profile_fields?
      reasons << 'Missing engagement details' unless engagement_configured?
      reasons << 'Tax profiles not submitted' unless tax_profiles_submitted?
      reasons << 'Payment not configured' unless payment_configured?
      reasons << 'I-9 form not uploaded' unless i9_uploaded?
      reasons << 'Direct deposit not authorized' unless direct_deposit_authorized?
      reasons << 'Child trust not authorized' unless child_trust_authorized?
      reasons << 'Agent/manager not authorized' unless agent_manager_authorized?
      reasons << 'Representatives not onboarded' unless representatives_onboarded?
      reasons << 'Work location not set' unless has_work_location?
      reasons << 'Start date not set' unless has_start_date?
      reasons
    end

    private

    def required_checks
      [
        company_member?,
        mandatory_profile_fields?,
        engagement_configured?,
        tax_profiles_submitted?,
        payment_configured?,
        i9_uploaded?,
        direct_deposit_authorized?,
        child_trust_authorized?,
        agent_manager_authorized?,
        representatives_onboarded?,
        has_work_location?,
        has_start_date?
      ]
    end

    def company_member? = payee.payable.is_a?(CompanyMember)
    def mandatory_profile_fields? = payee.payable&.mandatory_fields?
    def engagement_configured? = payee.internal_payee_engagement&.mandatory_fields?
    def i9_uploaded? = payee.document?('i9_form')
    def child_trust_authorized? = payee.child_trust_authorization_complete?
    def agent_manager_authorized? = payee.agent_manager_authorization_complete?
    def representatives_onboarded? = payee.representatives_onboarding_complete?
  end
end
