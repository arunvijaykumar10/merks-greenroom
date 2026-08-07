json.array! @deductions do |deduction|
  json.id deduction.id
  json.category deduction.deduction_category
  json.type deduction.deduction_type
  json.rate deduction.rate
  json.calculated_amount deduction.amount
  json.class_code deduction.class_code
  json.is_catch_up deduction.is_catch_up
end
