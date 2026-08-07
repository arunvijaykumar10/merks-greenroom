class CheckHqContractorService < CheckHqBaseService
  def create_contractor(contractor_data)
    payload = build_contractor_payload(contractor_data)
    payload[:company] = contractor_data[:company] # Only needed for creation
    response = post('/contractors', payload)
    handle_contractor_response(response, 'creation')
  end

  def update_contractor(contractor_id, contractor_data)
    payload = build_contractor_payload(contractor_data)
    response = put("/contractors/#{contractor_id}", payload)
    handle_contractor_response(response, 'update')
  end

  def get_contractors(company_id)
    response = get('/contractors', { company: company_id })
    if response[:success]
      { success: true, data: response[:data]['results'] }
    else
      { success: false, error: 'contractors fetch failed', details: response[:data] }
    end
  end

  private

  def build_contractor_payload(contractor_data)
    payload = {
      type: contractor_data[:type] || 'individual',
      first_name: contractor_data[:first_name],
      middle_name: contractor_data[:middle_name],
      last_name: contractor_data[:last_name],
      business_name: contractor_data[:business_name],
      company: contractor_data[:company],
      dob: format_date(contractor_data[:dob]),
      start_date: format_date(contractor_data[:start_date]),
      termination_date: format_date(contractor_data[:termination_date]),
      workplaces: contractor_data[:workplaces] || [],
      primary_workplace: contractor_data[:primary_workplace],
      email: contractor_data[:email],
      ssn: format_ssn(contractor_data[:ssn]),
      ein: format_ein(contractor_data[:ein]),
      default_net_pay_split: contractor_data[:default_net_pay_split],
      payment_method_preference: contractor_data[:payment_method_preference] || 'manual',
      '1099_nec_electronic_consent_provided': contractor_data[:electronic_consent] || false,
      metadata: contractor_data[:metadata] || {}
    }.compact

    if contractor_data[:address]
      payload[:address] = {
        line1: contractor_data[:address][:line1],
        line2: contractor_data[:address][:line2],
        city: contractor_data[:address][:city],
        state: contractor_data[:address][:state],
        postal_code: contractor_data[:address][:postal_code]
      }.compact
    end

    payload
  end

  def handle_contractor_response(response, action)
    handle_check_hq_response(response, 'contractor', action)
  end

  def format_ein(ein)
    return nil unless ein

    ein.to_s.gsub(/\D/, '').first(9)
  end
end
