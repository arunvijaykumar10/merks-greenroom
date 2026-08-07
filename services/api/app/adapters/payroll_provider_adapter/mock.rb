# frozen_string_literal: true

module PayrollProviderAdapter
  class Mock < Base
    attr_reader :employees, :contractors, :payrolls, :companies

    def initialize
      @employees = {}
      @contractors = {}
      @payrolls = {}
      @companies = {}
      @id_counter = 0
    end

    def create_employee(employee)
      id = next_id
      @employees[id] = employee.attributes.merge(external_id: id)
      normalize_response(success: true, data: { id:, external_id: id })
    end

    def update_employee(employee_id, data)
      return normalize_response(success: false, error: 'Not found') unless @employees[employee_id]

      @employees[employee_id].merge!(data)
      normalize_response(success: true, data: { id: employee_id, external_id: employee_id })
    end

    def get_employee(employee_id)
      employee = @employees[employee_id]
      return normalize_response(success: false, error: 'Not found') unless employee

      normalize_response(success: true, data: employee)
    end

    def terminate_employee(employee_id, date)
      return normalize_response(success: false, error: 'Not found') unless @employees[employee_id]

      @employees[employee_id][:termination_date] = date
      @employees[employee_id][:active] = false
      normalize_response(success: true)
    end

    def create_contractor(contractor)
      id = next_id
      @contractors[id] = contractor.attributes.merge(external_id: id)
      normalize_response(success: true, data: { id:, external_id: id })
    end

    def update_contractor(contractor_id, data)
      return normalize_response(success: false, error: 'Not found') unless @contractors[contractor_id]

      @contractors[contractor_id].merge!(data)
      normalize_response(success: true, data: { id: contractor_id, external_id: contractor_id })
    end

    def create_payroll(payroll_run)
      id = next_id
      @payrolls[id] = payroll_run.attributes.merge(external_id: id, status: 'draft')
      normalize_response(success: true, data: { id:, external_id: id, status: 'draft' })
    end

    def update_payroll(payroll_id, data)
      return normalize_response(success: false, error: 'Not found') unless @payrolls[payroll_id]

      @payrolls[payroll_id].merge!(data)
      normalize_response(success: true, data: { id: payroll_id, external_id: payroll_id })
    end

    def preview_payroll(payroll_id)
      payroll = @payrolls[payroll_id]
      return normalize_response(success: false, error: 'Not found') unless payroll

      normalize_response(success: true, data: payroll.merge(preview: true))
    end

    def approve_payroll(payroll_id)
      return normalize_response(success: false, error: 'Not found') unless @payrolls[payroll_id]

      @payrolls[payroll_id][:status] = 'approved'
      normalize_response(success: true)
    end

    def create_company(company)
      id = next_id
      @companies[id] = company.attributes.merge(external_id: id)
      normalize_response(success: true, data: { id:, external_id: id })
    end

    def update_company(company_id, data)
      return normalize_response(success: false, error: 'Not found') unless @companies[company_id]

      @companies[company_id].merge!(data)
      normalize_response(success: true, data: { id: company_id, external_id: company_id })
    end

    def reset!
      @employees.clear
      @contractors.clear
      @payrolls.clear
      @companies.clear
      @id_counter = 0
    end

    private

    def next_id
      @id_counter += 1
      "mock_#{@id_counter}"
    end
  end
end
