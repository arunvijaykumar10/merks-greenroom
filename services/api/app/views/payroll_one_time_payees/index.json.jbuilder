json.status 'success'
json.data do
  json.payroll_run do
    json.id @payroll_run.id
    json.period_start @payroll_run.period_start
    json.period_end @payroll_run.period_end
    json.frequency @payroll_run.frequency
    json.payday @payroll_run.pay_date
  end
  json.one_time_payees @payroll_one_time_payees do |payee|
    json.id payee.id
    json.company_name payee.company_name
    json.ein payee.ein
    json.account_number payee.account_number
    json.routing_number payee.routing_number
    json.bank_name payee.bank_name
    json.addresses_attributes payee.addresses do |address|
      json.address_type address.address_type
      json.address_line_1 address.address_line_1
      json.address_line_2 address.address_line_2
      json.city address.city
      json.state address.state
      json.zip_code address.zip_code
    end
    json.cost_code payee.cost_code
    json.amount payee.amount
    json.class_name payee.class_name
    json.receipt payee.receipt.attached? ? rails_blob_url(payee.receipt) : nil
  end
end
