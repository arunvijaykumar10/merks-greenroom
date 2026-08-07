class CheckHqPayrollItemService < CheckHqBaseService
  def create_payroll_item(payroll_ext_id, employee_ext_id, workplace_ext_id, amount, hours = nil)
    payload = build_payroll_item_payload(payroll_ext_id, employee_ext_id, workplace_ext_id, amount, hours)
    response = post('/payroll_items', payload)
    response[:data]
  end

  def batch_create_payroll_items(payloads)
    response = post('/payroll_items', payloads)
    response[:data]
  end

  def update_payroll_item(item_ext_id, payload)
    response = patch("/payroll_items/#{item_ext_id}", payload)
    response[:data]
  end

  def delete_payroll_item(item_ext_id)
    delete("/payroll_items/#{item_ext_id}")
  end

  def create_contractor_payment(contractor_ext_id, payroll_ext_id, amount, workplace_ext_id)
    payload = {
      payroll: payroll_ext_id,
      contractor: contractor_ext_id,
      workplace: workplace_ext_id,
      amount: amount.to_s
    }
    response = post('/contractor_payments', payload)
    response[:data]
  end

  def batch_create_contractor_payments(payloads)
    response = post('/contractor_payments', payloads)
    response[:data]
  end

  def update_contractor_payment(payment_ext_id, contractor_ext_id, payroll_ext_id, amount, workplace_ext_id)
    payload = {
      payroll: payroll_ext_id,
      contractor: contractor_ext_id,
      workplace: workplace_ext_id,
      amount: amount.to_s
    }
    response = patch("/contractor_payments/#{payment_ext_id}", payload)
    response[:data]
  end

  def delete_contractor_payment(payment_ext_id)
    delete("/contractor_payments/#{payment_ext_id}")
  end

  private

  def build_payroll_item_payload(payroll_ext_id, employee_ext_id, workplace_ext_id, amount, hours = nil)
    hours_value = hours&.positive? ? hours.to_f : 40.0

    earning = {
      type: 'hourly',
      workplace: workplace_ext_id,
      amount: amount.to_s,
      hours: hours_value
    }

    {
      payroll: payroll_ext_id,
      employee: employee_ext_id,
      payment_method: 'manual',
      supplemental_tax_calc_method: 'flat',
      earnings: [earning]
    }
  end
end
