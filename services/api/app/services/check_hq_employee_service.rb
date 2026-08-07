class CheckHqEmployeeService < CheckHqBaseService
  def create_employee(employee_data)
    payload = build_employee_payload(employee_data)
    response = post('/employees', payload)
    handle_employee_response(response, 'creation')
  end

  def update_employee(employee_id, employee_data)
    payload = build_employee_payload(employee_data)
    response = put("/employees/#{employee_id}", payload)
    handle_employee_response(response, 'update')
  end

  def get_employees(company_id)
    response = get('/employees', { company: company_id })
    if response[:success]
      { success: true, data: response[:data]['results'] }
    else
      { success: false, error: 'Employees fetch failed', details: response[:data] }
    end
  end

  private

  def build_employee_payload(employee_data)
    payload = {
      first_name: employee_data[:first_name],
      last_name: employee_data[:last_name],
      email: employee_data[:email],
      dob: format_date(employee_data[:dob]),
      company: employee_data[:company],
      start_date: format_date(employee_data[:start_date]),
      termination_date: format_date(employee_data[:termination_date]),
      workplaces: employee_data[:workplaces] || [],
      primary_workplace: employee_data[:primary_workplace],
      ssn: format_ssn(employee_data[:ssn]),
      payment_method_preference: 'manual',
      active: true,
      w2_electronic_consent_provided: true
    }.compact

    if employee_data[:residence]
      payload[:residence] = {
        line1: employee_data[:residence][:line1],
        line2: employee_data[:residence][:line2],
        city: employee_data[:residence][:city],
        state: employee_data[:residence][:state],
        postal_code: employee_data[:residence][:postal_code]
      }.compact
    end

    payload[:metadata] = employee_data[:metadata] if employee_data[:metadata]
    payload
  end

  def handle_employee_response(response, action)
    handle_check_hq_response(response, 'employee', action)
  end
end
