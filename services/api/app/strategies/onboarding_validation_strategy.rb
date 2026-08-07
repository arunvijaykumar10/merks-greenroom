# frozen_string_literal: true

module OnboardingValidationStrategy
  class Base
    def initialize(payee)
      @payee = payee
    end

    def complete?
      raise NotImplementedError, 'Subclass must implement complete?'
    end

    def incomplete_reasons
      raise NotImplementedError, 'Subclass must implement incomplete_reasons'
    end

    protected

    attr_reader :payee

    def tax_profiles_submitted? = payee.all_tax_profiles_submitted?
    def payment_configured? = payee.payment_config&.mandatory_fields?
    def direct_deposit_authorized? = payee.direct_deposit_authorization_complete?
    def work_location? = payee.work_location.present?
    def start_date? = payee.job_start_date.present?
  end

  def self.for(payee)
    case payee.payee_type
    when 'employee' then Employee.new(payee)
    when 'contractor', 'vendor' then Contractor.new(payee)
    when 'loanout' then LoanOut.new(payee)
    else
      raise ArgumentError, "Unknown payee type: #{payee.payee_type}"
    end
  end
end
