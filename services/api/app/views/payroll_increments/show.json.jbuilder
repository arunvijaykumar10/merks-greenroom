period_end = @payroll_run.period_end
class_code = period_end ? "w/e #{period_end.strftime('%d/%m/%y')}" : nil

json.id @increment.id
json.description @increment.description
json.rate @increment.rate
json.units @increment.units
json.calculated_amount @increment.amount
json.class_code class_code
json.cost_code @increment.cost_code
