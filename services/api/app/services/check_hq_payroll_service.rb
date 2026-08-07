class CheckHqPayrollService < CheckHqBaseService
  def create_payroll(payroll_data)
    payload = build_payroll_payload(payroll_data)
    response = post('/payrolls', payload)
    handle_payroll_response(response, 'creation')
  end

  def create_off_cycle_payroll(payroll_data, off_cycle_options)
    payload = build_payroll_payload(payroll_data.merge(
                                      type: 'off_cycle',
                                      off_cycle_options: off_cycle_options
                                    ))
    response = post('/payrolls', payload)
    handle_payroll_response(response, 'off-cycle creation')
  end

  def preview_payroll(payroll_id)
    params = {
      async: false,
      include_items: true,
      include_contractor_payments: true
    }
    response = get("/payrolls/#{payroll_id}/preview", params)
    handle_payroll_response(response, 'preview')
  end

  def approve_payroll(payroll_id)
    response = post("/payrolls/#{payroll_id}/approve", {})
    handle_approve_response(response)
  end

  private

  def build_payroll_payload(payroll_data)
    payload = {
      company: payroll_data[:company],
      period_start: format_date(payroll_data[:period_start]),
      period_end: format_date(payroll_data[:period_end]),
      payday: format_date(payroll_data[:payday]),
      processing_period: payroll_data[:processing_period],
      type: payroll_data[:type] || 'regular',
      pay_frequency: payroll_data[:pay_frequency],
      funding_payment_method: payroll_data[:funding_payment_method] || 'ach',
      bank_account: payroll_data[:bank_account]
    }.compact

    # Add off-cycle options if payroll type is off_cycle
    if payroll_data[:type] == 'off_cycle' && payroll_data[:off_cycle_options].present?
      payload[:off_cycle_options] = payroll_data[:off_cycle_options]
    end

    payload
  end

  def handle_payroll_response(response, action)
    handle_check_hq_response(response, 'payroll', action)
  end

  def handle_approve_response(response)
    if response[:success]
      { success: true, data: response[:data] }
    elsif response[:data]&.dig('error', 'type') == 'payroll_already_approved'
      { success: false, error: 'payroll_already_approved', message: 'Payroll is already approved' }
    else
      { success: false, error: 'Payroll approval failed', status: response[:status], details: response[:data] }
    end
  end
end
