class CheckHqBankAccountService < CheckHqBaseService
  BANK_ACCOUNTS_ENDPOINT = '/bank_accounts'.freeze

  def create_bank_account(bank_account_data)
    payload = build_bank_account_payload(bank_account_data)
    response = post(BANK_ACCOUNTS_ENDPOINT, payload)
    handle_bank_account_response(response, 'creation')
  end

  def update_bank_account(bank_account_id, bank_account_data)
    payload = build_bank_account_payload(bank_account_data)
    response = put("#{BANK_ACCOUNTS_ENDPOINT}/#{bank_account_id}", payload)
    handle_bank_account_response(response, 'update')
  end

  def get_bank_account(bank_account_id)
    response = get("#{BANK_ACCOUNTS_ENDPOINT}/#{bank_account_id}")
    handle_bank_account_response(response, 'retrieval')
  end

  def get_bank_accounts(company_id)
    response = get(BANK_ACCOUNTS_ENDPOINT, { company: company_id })
    if response[:success]
      { success: true, data: response[:data]['results'] }
    else
      { success: false, error: 'Bank accounts fetch failed', details: response[:data] }
    end
  end

  def get_employee_bank_accounts(employee_id)
    response = get(BANK_ACCOUNTS_ENDPOINT, { employee: employee_id })
    if response[:success]
      { success: true, data: response[:data]['results'] }
    else
      { success: false, error: 'Employee bank accounts fetch failed', details: response[:data] }
    end
  end

  def get_contractor_bank_accounts(contractor_id)
    response = get(BANK_ACCOUNTS_ENDPOINT, { contractor: contractor_id })
    if response[:success]
      { success: true, data: response[:data]['results'] }
    else
      { success: false, error: 'Contractor bank accounts fetch failed', details: response[:data] }
    end
  end

  private

  def build_bank_account_payload(bank_account_data)
    payload = {}

    # One of employee, company, or contractor is required
    payload[:employee] = bank_account_data[:employee] if bank_account_data[:employee]
    payload[:company] = bank_account_data[:company] if bank_account_data[:company]
    payload[:contractor] = bank_account_data[:contractor] if bank_account_data[:contractor]
    payload[:metadata] = bank_account_data[:metadata] if bank_account_data[:metadata]

    if bank_account_data[:raw_bank_account]
      payload[:raw_bank_account] = {
        account_number: bank_account_data[:raw_bank_account][:account_number],
        routing_number: bank_account_data[:raw_bank_account][:routing_number],
        institution_name: bank_account_data[:raw_bank_account][:institution_name],
        subtype: bank_account_data[:raw_bank_account][:subtype]
      }.compact
    end

    payload
  end

  def handle_bank_account_response(response, action)
    handle_check_hq_response(response, 'bank account', action)
  end
end
