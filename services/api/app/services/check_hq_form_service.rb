class CheckHqFormService < CheckHqBaseService
  def get_employee_forms(employee_id)
    response = get("/employees/#{employee_id}/forms")
    handle_form_response(response, 'get employee forms')
  end

  def get_form_details(employee_id, form_id)
    response = get("/employees/#{employee_id}/forms/#{form_id}")
    handle_form_response(response, 'get form details')
  end

  def submit_form(employee_id, form_id, parameters)
    Rails.logger.info "Submit form - Employee: #{employee_id}, Form: #{form_id}, Parameters: #{parameters.inspect}"
    raise StandardError, 'Parameters cannot be nil' if parameters.nil?

    payload = { parameters: parameters }
    response = post("/employees/#{employee_id}/forms/#{form_id}/submit", payload)
    handle_form_response(response, 'submit form')
  end

  def get_contractor_forms(contractor_id)
    response = get("/contractors/#{contractor_id}/forms")
    handle_form_response(response, 'get contractor forms')
  end

  def get_contractor_form_details(contractor_id, form_id)
    response = get("/contractors/#{contractor_id}/forms/#{form_id}")
    handle_form_response(response, 'get contractor form details')
  end

  def submit_contractor_form(contractor_id, form_id, parameters)
    Rails.logger.info "Submit contractor form - Contractor: #{contractor_id}, Form: #{form_id}, Parameters: #{parameters.inspect}"
    raise StandardError, 'Parameters cannot be nil' if parameters.nil?

    payload = { parameters: parameters }
    response = post("/contractors/#{contractor_id}/forms/#{form_id}/submit", payload)
    handle_form_response(response, 'submit contractor form')
  end

  private

  def handle_form_response(response, action)
    if response[:success]
      response[:data]
    else
      error_details = response[:data]['error'] || response[:data]
      error_message = error_details['message'] || 'Unknown error'
      raise StandardError, "Check HQ #{action} failed: #{error_message}"
    end
  end
end
