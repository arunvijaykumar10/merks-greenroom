# frozen_string_literal: true

class CheckHqServiceFactory
  class << self
    def for(service_type, cached: true)
      return service_class_for(service_type).new unless cached

      @services ||= {}
      @services[service_type] ||= service_class_for(service_type).new
    end

    def employee_service
      self.for(:employee)
    end

    def contractor_service
      self.for(:contractor)
    end

    def payroll_service
      self.for(:payroll)
    end

    def company_service
      self.for(:company)
    end

    def form_service
      self.for(:form)
    end

    def bank_account_service
      self.for(:bank_account)
    end

    def workplace_service
      self.for(:workplace)
    end

    def signatory_service
      self.for(:signatory)
    end

    def payroll_item_service
      self.for(:payroll_item)
    end

    def reset_cache!
      @services = {}
    end

    private

    def service_class_for(service_type)
      case service_type
      when :employee then CheckHqEmployeeService
      when :contractor then CheckHqContractorService
      when :payroll then CheckHqPayrollService
      when :company then CheckHqCompanyService
      when :form then CheckHqFormService
      when :bank_account then CheckHqBankAccountService
      when :workplace then CheckHqWorkplaceService
      when :signatory then CheckHqSignatoryService
      when :payroll_item then CheckHqPayrollItemService
      else
        raise ArgumentError, "Unknown CheckHQ service type: #{service_type}"
      end
    end
  end
end
