period_end = @payroll_run.period_end
class_code = period_end ? "w/e #{period_end.strftime('%d/%m/%y')}" : nil

json.id adjustment.id
json.category adjustment.salary_adjustment_category.name
json.rate adjustment.rate
json.units adjustment.units
json.amount adjustment.amount
json.cost_code adjustment.cost_code
json.class_code class_code
json.prorate_data adjustment.prorate_data
