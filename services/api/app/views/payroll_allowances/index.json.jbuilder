json.array! @payroll_allowances do |allowance|
  json.id allowance.id
  json.allowance_type allowance.allowance_type
  json.description allowance.description
  json.amount allowance.amount
  json.code allowance.code
end
