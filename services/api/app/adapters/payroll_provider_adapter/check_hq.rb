# frozen_string_literal: true

module PayrollProviderAdapter
  class CheckHq < Base
    def initialize
      @services = CheckHqServiceFactory.instance
    end

    def create_employee(employee)
      data = map_employee_to_checkhq(employee)
      result = @services.employee_service.create_employee(data)
      normalize_response(success: result.present?, data: map_response(result, :employee))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def update_employee(employee_id, data)
      checkhq_data = map_updates_to_checkhq(data)
      result = @services.employee_service.update_employee(employee_id, checkhq_data)
      normalize_response(success: result.present?, data: map_response(result, :employee))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def get_employee(employee_id)
      result = @services.employee_service.get_employee(employee_id)
      normalize_response(success: result.present?, data: map_response(result, :employee))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def terminate_employee(employee_id, date)
      result = @services.employee_service.update_employee(employee_id, { termination_date: date, active: false })
      normalize_response(success: result.present?)
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def create_contractor(contractor)
      data = map_contractor_to_checkhq(contractor)
      result = @services.contractor_service.create_contractor(data)
      normalize_response(success: result.present?, data: map_response(result, :contractor))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def update_contractor(contractor_id, data)
      checkhq_data = map_updates_to_checkhq(data)
      result = @services.contractor_service.update_contractor(contractor_id, checkhq_data)
      normalize_response(success: result.present?, data: map_response(result, :contractor))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def create_payroll(payroll_run)
      data = map_payroll_to_checkhq(payroll_run)
      result = @services.payroll_service.create_payroll(data)
      normalize_response(success: result.present?, data: map_response(result, :payroll))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def update_payroll(payroll_id, data)
      result = @services.payroll_service.update_payroll(payroll_id, data)
      normalize_response(success: result.present?, data: map_response(result, :payroll))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def preview_payroll(payroll_id)
      result = @services.payroll_service.preview_payroll(payroll_id)
      normalize_response(success: result.present?, data: result)
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def approve_payroll(payroll_id)
      result = @services.payroll_service.approve_payroll(payroll_id)
      normalize_response(success: result.present?)
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def create_company(company)
      data = map_company_to_checkhq(company)
      result = @services.company_service.create_company(data)
      normalize_response(success: result.present?, data: map_response(result, :company))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    def update_company(company_id, data)
      result = @services.company_service.update_company(company_id, data)
      normalize_response(success: result.present?, data: map_response(result, :company))
    rescue StandardError => e
      normalize_response(success: false, error: e.message)
    end

    FIELD_MAPPING = {
      date_of_birth: :dob,
      social_security_number: :ssn
    }.freeze
    private_constant :FIELD_MAPPING

    private

    def map_employee_to_checkhq(employee)
      {
        first_name: employee.first_name,
        last_name: employee.last_name,
        email: employee.email,
        dob: employee.date_of_birth,
        ssn: employee.ssn,
        company: employee.company.ext_api_id,
        start_date: employee.job_start_date,
        workplaces: employee.workplaces.filter_map(&:ext_api_id),
        primary_workplace: employee.primary_workplace&.ext_api_id
      }.compact
    end

    def map_contractor_to_checkhq(contractor)
      {
        first_name: contractor.first_name,
        last_name: contractor.last_name,
        email: contractor.email,
        company: contractor.company.ext_api_id,
        business_name: contractor.business_name,
        ein: contractor.ein
      }.compact
    end

    def map_payroll_to_checkhq(payroll_run)
      {
        company: payroll_run.company.ext_api_id,
        period_start: payroll_run.period_start,
        period_end: payroll_run.period_end,
        payday: payroll_run.payday,
        pay_frequency: payroll_run.frequency,
        type: payroll_run.payroll_type || 'regular'
      }.compact
    end

    def map_company_to_checkhq(company)
      {
        name: company.name,
        ein: company.fein,
        business_type: company.company_type
      }.compact
    end

    def map_updates_to_checkhq(data)
      data.transform_keys { |k| FIELD_MAPPING[k] || k }
    end

    def map_response(response, type)
      return nil unless response

      {
        id: response['id'],
        external_id: response['id'],
        status: response['active'] ? 'active' : 'inactive'
      }.merge(type_specific_fields(response, type))
    end

    def type_specific_fields(response, type)
      case type
      when :employee then { first_name: response['first_name'], last_name: response['last_name'] }
      when :contractor then { business_name: response['business_name'] }
      when :payroll then { payday: response['payday'] }
      when :company then { name: response['name'] }
      else {}
      end
    end
  end
end
