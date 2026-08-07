json.id @payroll_one_time_payee.id
json.company_name @payroll_one_time_payee.company_name
json.ein @payroll_one_time_payee.ein
json.account_number @payroll_one_time_payee.account_number
json.routing_number @payroll_one_time_payee.routing_number
json.bank_name @payroll_one_time_payee.bank_name
json.addresses_attributes @payroll_one_time_payee.addresses do |address|
  json.address_type address.address_type
  json.address_line_1 address.address_line_1
  json.address_line_2 address.address_line_2
  json.city address.city
  json.state address.state
  json.zip_code address.zip_code
end
json.cost_code @payroll_one_time_payee.cost_code
json.amount @payroll_one_time_payee.amount
json.class_name @payroll_one_time_payee.class_name
json.receipt @payroll_one_time_payee.receipt.attached? ? rails_blob_url(@payroll_one_time_payee.receipt) : nil
