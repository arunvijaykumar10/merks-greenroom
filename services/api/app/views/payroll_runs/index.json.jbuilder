json.array! @payroll_runs do |run|
  json.id run.id
  json.payroll_type run.payroll_type
  json.period_start_date run.period_start_date
  json.period_end_date run.period_end_date
  json.pay_date run.pay_date
  json.status run.status
  json.description run.description
  json.total_gross_wages run.total_gross_wages
  json.total_net_pay run.total_net_pay
  json.total_fees run.total_fees
  json.payee_count run.payroll_line_items.count
  json.created_at run.created_at
  json.updated_at run.updated_at
end
