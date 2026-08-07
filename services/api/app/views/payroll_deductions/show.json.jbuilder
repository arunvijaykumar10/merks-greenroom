period_end = @payroll_run.period_end
class_code = period_end ? "w/e #{period_end.strftime('%d/%m/%y')}" : nil

json.id @deduction.id
json.deduction_category @deduction.deduction_category
json.deduction_type @deduction.deduction_type
json.amount @deduction.rate
json.units @deduction.units
json.calculated_amount @deduction.amount
json.class_code class_code
json.is_catch_up @deduction.is_catch_up
