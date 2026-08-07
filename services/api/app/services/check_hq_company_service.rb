class CheckHqCompanyService < CheckHqBaseService
  def create_company(company_params)
    response = post('/companies', format_company_params(company_params))
    handle_company_response(response)
  end

  def list_companies
    response = get('/companies', { active: true, limit: 1000 })
    handle_list_company_response(response)
  end

  def list_companies_grouped_by_email
    response = get('/companies', { active: true, limit: 1000 })
    return { success: false, error: 'Failed to fetch companies' } unless response[:success]

    grouped = response[:data]['results'].group_by { |company| company['email'] }
    { success: true, data: grouped }
  end

  def update_company(company_id, company_params)
    response = put("/companies/#{company_id}", format_company_params(company_params))
    handle_company_response(response)
  end

  def get_company(company_id)
    response = get("/companies/#{company_id}")
    handle_company_response(response)
  end

  def get_company_tax_params(company_id)
    response = get("/company_tax_params/#{company_id}")
    handle_tax_params_response(response)
  end

  def update_company_tax_params(company_id, tax_params)
    response = patch("/company_tax_params/#{company_id}", tax_params)
    handle_tax_params_response(response)
  end

  def create_pay_schedule(pay_schedule_params)
    response = post('/pay_schedules', format_pay_schedule_params(pay_schedule_params))
    handle_pay_schedule_response(response)
  end

  def list_pay_schedules(company_id)
    response = get("/pay_schedules?company=#{company_id}")
    if response[:success] && response[:data]['results']
      filtered_results = response[:data]['results'].select { |schedule| schedule['company'] == company_id }
      response[:data]['results'] = filtered_results
    end
    handle_pay_schedule_response(response)
  end

  def update_pay_schedule(pay_schedule_id, pay_schedule_params)
    response = patch("/pay_schedules/#{pay_schedule_id}", format_pay_schedule_params(pay_schedule_params))
    handle_pay_schedule_response(response)
  end

  def list_payrolls(company_id, status = nil)
    url = "/payrolls?company=#{company_id}"
    url += "&status=#{status}" if status
    response = get(url)
    handle_payroll_response(response)
  end

  def delete_payroll(payroll_id)
    response = delete("/payrolls/#{payroll_id}")
    handle_payroll_response(response)
  end

  def get_paydays(pay_schedule_id, start_date)
    response = get("/pay_schedules/#{pay_schedule_id}/paydays?start=#{start_date}")
    handle_payroll_response(response)
  end

  def get_bank_authorization_url(company_id, signer_params)
    response = post("/companies/#{company_id}/components/payment_setup", signer_params)
    handle_company_response(response)
  end

  def get_filing_authorization_url(company_id, filing_params)
    response = post("/companies/#{company_id}/components/filing_authorization", filing_params)
    handle_company_response(response)
  end

  def get_filings(company_id)
    response = get("/filings?company=#{company_id}")
    handle_filing_response(response)
  end

  private

  def format_company_params(params)
    formatted = {
      legal_name: params[:name],
      trade_name: params[:name],
      other_business_name: params[:name],
      business_type: map_business_type(params[:company_type]),
      industry_type: 'arts_or_entertainment_or_recreation',
      email: params[:email],
      default_bank_account: params[:default_bank_account],
      phone: format_phone(params[:phone]),
      pay_frequency: format_pay_frequency(params[:pay_frequency]),
      start_date: format_start_date(params[:start_date])
    }.compact

    if params[:address].present?
      formatted[:address] = {
        line1: params[:address][:address_line_1],
        line2: params[:address][:address_line_2],
        city: params[:address][:city],
        state: params[:address][:state],
        postal_code: params[:address][:zip_code],
        country: params[:address][:country] || 'US'
      }.compact
    end

    formatted
  end

  def map_business_type(company_type)
    case company_type
    when 'Limited Liability Company'
      'llc'
    when 'Single-member LLC/Sole Proprietor'
      'sole_proprietorship'
    when 'Corporation'
      'c_corporation'
    when 'Limited Partnership'
      'partnership'
    when 'Non-Profit'
      'c_corporation'
    else
      'llc'
    end
  end

  def format_phone(phone)
    return nil if phone.blank?

    phone.gsub(/[()\-\s]/, '')
  end

  def format_pay_frequency(frequency)
    return nil if frequency.blank?

    case frequency.downcase
    when 'bi-weekly'
      'biweekly'
    when 'semi-monthly'
      'semimonthly'
    else
      frequency.downcase
    end
  end

  def format_start_date(date)
    return nil if date.blank?

    parsed_date = Date.parse(date.to_s)
    today = Date.current

    effective_date = [parsed_date, today].max
    # Ensure it's a weekday (Monday–Friday)
    effective_date += 1.day while effective_date.saturday? || effective_date.sunday?

    effective_date.strftime('%Y-%m-%d')
  rescue ArgumentError
    nil
  end

  def handle_company_response(response)
    if response[:success]
      { success: true, data: response[:data] }
    else
      { success: false, error: 'Company operation failed', status: response[:status], details: response[:data] }
    end
  end

  def handle_list_company_response(response)
    if response[:success]
      { success: true, data: response['results'] }
    else
      { success: false, error: 'Company operation failed', status: response[:status], details: response[:data] }
    end
  end

  def handle_tax_params_response(response)
    if response[:success]
      { success: true, data: response[:data] }
    else
      { success: false, error: 'Tax parameters fetch failed', status: response[:status], details: response[:data] }
    end
  end

  def format_pay_schedule_params(params)
    {
      company: params[:company],
      name: params[:name],
      pay_frequency: format_pay_frequency(params[:pay_frequency]),
      first_payday: params[:first_payday],
      second_payday: params[:second_payday],
      first_period_end: params[:first_period_end],
      metadata: params[:metadata]
    }.compact
  end

  def handle_pay_schedule_response(response)
    if response[:success]
      { success: true, data: response[:data] }
    else
      { success: false, error: 'Pay schedule creation failed', status: response[:status], details: response[:data] }
    end
  end

  def handle_payroll_response(response)
    if response[:success]
      { success: true, data: response[:data] }
    else
      { success: false, error: 'Payroll operation failed', status: response[:status], details: response[:data] }
    end
  end

  def handle_filing_response(response)
    if response[:success]
      { success: true, data: response[:data] }
    else
      { success: false, error: 'Filing operation failed', status: response[:status], details: response[:data] }
    end
  end
end
