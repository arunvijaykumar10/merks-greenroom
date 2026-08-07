# frozen_string_literal: true

class CheckHqFacade
  def initialize(company)
    @company = company
    @factory = CheckHqServiceFactory.instance
  end

  def setup_payee(payee)
    case payee
    in { payee_type: 'employee' }
      setup_employee(payee)
    in { payee_type: 'contractor' | 'vendor' }
      setup_contractor(payee)
    in { payee_type: 'loanout' }
      setup_loanout(payee)
    end
  end

  def setup_employee(payee)
    result = {}

    employee_result = @factory.employee_service.create_employee(employee_data_from_payee(payee))
    result[:employee] = employee_result
    payee.update(ext_api_id: employee_result['id'])

    result[:forms] = @factory.form_service.get_employee_forms(employee_result['id']) if @factory.respond_to?(:form_service)
    result[:payment] = setup_payment_method(employee_result['id'], payee.payment_config) if payee.payment_config
    result[:workplace] = setup_workplace(employee_result['id'], payee.work_location) if payee.work_location

    result
  rescue StandardError => e
    @factory.employee_service.delete_employee(employee_result['id']) if employee_result
    raise e
  end

  def setup_contractor(payee)
    result = {}

    contractor_result = @factory.contractor_service.create_contractor(contractor_data_from_payee(payee))
    result[:contractor] = contractor_result
    payee.update(ext_api_id: contractor_result['id'])

    result[:payment] = setup_payment_method(contractor_result['id'], payee.payment_config) if payee.payment_config

    result
  end

  def setup_loanout(payee)
    contractor_result = @factory.contractor_service.create_contractor(contractor_data_from_payee(payee))
    payee.update(ext_api_id: contractor_result['id'])
    { contractor: contractor_result }
  end

  def run_payroll(payroll_run)
    payroll_result = @factory.payroll_service.create_payroll(payroll_data_from_run(payroll_run))
    payroll_run.update(ext_api_id: payroll_result['id'])

    payroll_run.payroll_employees.each { add_employee_to_payroll(payroll_result['id'], it) }

    preview = @factory.payroll_service.preview_payroll(payroll_result['id'])
    sync_payroll_calculations(payroll_run, preview)

    @factory.payroll_service.approve_payroll(payroll_result['id']) if @company.auto_approve_payroll?

    { success: true, payroll_id: payroll_result['id'], preview: preview }
  end

  def sync_company
    company_data = {
      name: @company.name,
      legal_name: @company.legal_name,
      ein: @company.fein,
      address: address_from_company
    }

    if @company.ext_api_id
      @factory.company_service.update_company(@company.ext_api_id, company_data)
    else
      result = @factory.company_service.create_company(company_data)
      @company.update(ext_api_id: result['id'])
    end
  end

  private

  def employee_data_from_payee(payee)
    {
      first_name: payee.payable.profile.first_name,
      last_name: payee.payable.profile.last_name,
      email: payee.payable.profile.email,
      ssn: payee.payable.profile.ssn,
      date_of_birth: payee.payable.profile.dob
    }
  end

  def contractor_data_from_payee(payee)
    {
      name: payee.full_name,
      email: payee.email,
      type: payee.loanout? ? 'business' : 'individual'
    }
  end

  def payroll_data_from_run(payroll_run)
    {
      company: @company.ext_api_id,
      period_start: payroll_run.period_start,
      period_end: payroll_run.period_end,
      payday: payroll_run.paydate
    }
  end

  def setup_payment_method(_entity_id, payment_config)
    return unless payment_config.direct_deposit?

    {
      routing_number: payment_config.routing_number,
      account_number: payment_config.bank_account_number
    }
  end

  def setup_workplace(_employee_id, work_location)
    return unless work_location.ext_api_id

    { workplace: work_location.ext_api_id }
  end

  def add_employee_to_payroll(payroll_id, employee)
    @factory.payroll_item_service.create_payroll_item(
      payroll_id,
      employee.payee.ext_api_id,
      employee.payee.work_location&.ext_api_id,
      employee.taxable_income,
      employee.hours
    )
  end

  def sync_payroll_calculations(payroll_run, preview)
    return unless preview['employees']

    preview['employees'].each do |emp_data|
      payroll_employee = payroll_run.payroll_employees.find_by(ext_api_id: emp_data['id'])
      next unless payroll_employee

      payroll_employee.update(
        external_api_tax_breakdown: emp_data['taxes'],
        total_taxes: emp_data['taxes']&.sum { |t| t['amount'].to_f } || 0
      )
    end
  end

  def address_from_company
    address = @company.addresses.primary.first
    return unless address

    {
      line1: address.address_line_1,
      line2: address.address_line_2,
      city: address.city,
      state: address.state,
      zip: address.zip_code
    }
  end
end
