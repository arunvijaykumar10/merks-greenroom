class CheckHqSignatoryService < CheckHqBaseService
  def create_signatory(company_id, signatory_data)
    payload = build_signatory_payload(signatory_data)
    response = post("/companies/#{company_id}/signatories", payload)
    handle_signatory_response(response, 'creation')
  end

  def get_signatories(company_id)
    response = get("/companies/#{company_id}/signatories")
    if response[:success]
      { success: true, data: response[:data] }
    else
      { success: false, error: 'Signatories fetch failed', details: response[:data] }
    end
  end

  private

  def build_signatory_payload(signatory_data)
    {
      first_name: signatory_data[:first_name],
      middle_name: signatory_data[:middle_name],
      last_name: signatory_data[:last_name],
      title: signatory_data[:title],
      email: signatory_data[:email]
    }.compact
  end

  def handle_signatory_response(response, action)
    handle_check_hq_response(response, 'signatory', action)
  end
end
