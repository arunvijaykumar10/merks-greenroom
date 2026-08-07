# frozen_string_literal: true

module PayrollProviderAdapter
  class Base
    # Employee Operations
    def create_employee(employee) = raise NotImplementedError
    def update_employee(employee_id, data) = raise NotImplementedError
    def get_employee(employee_id) = raise NotImplementedError
    def terminate_employee(employee_id, date) = raise NotImplementedError

    # Contractor Operations
    def create_contractor(contractor) = raise NotImplementedError
    def update_contractor(contractor_id, data) = raise NotImplementedError

    # Payroll Operations
    def create_payroll(payroll_run) = raise NotImplementedError
    def update_payroll(payroll_id, data) = raise NotImplementedError
    def preview_payroll(payroll_id) = raise NotImplementedError
    def approve_payroll(payroll_id) = raise NotImplementedError

    # Company Operations
    def create_company(company) = raise NotImplementedError
    def update_company(company_id, data) = raise NotImplementedError

    protected

    def normalize_response(success:, data: nil, error: nil) = { success:, data:, error: }.compact
  end

  class << self
    def current
      adapter_for(Rails.application.config.payroll_provider || 'check_hq')
    end

    def adapter_for(provider_name)
      case provider_name.to_s
      when 'check_hq' then CheckHq.new
      when 'mock' then Mock.new
      else raise ArgumentError, "Unknown provider: #{provider_name}"
      end
    end
  end
end
