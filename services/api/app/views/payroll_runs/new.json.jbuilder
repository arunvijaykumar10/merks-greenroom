json.status 'success'
json.message 'Payroll run form ready'
json.data do
  json.payroll_run do
    json.frequency @payroll_run.frequency
    json.company_id @payroll_run.company.id
    json.payroll_config_id @company.payroll_config&.id
    json.calculation_mode @company.payroll_config&.calculation_mode
    json.period_start @payroll_run.period_start
    json.period_end @payroll_run.period_end
    json.schedule_day @payroll_run.instance_variable_get(:@schedule_day)
    json.payday @payroll_run.instance_variable_get(:@payday)
    json.completion_deadline @payroll_run.instance_variable_get(:@completion_deadline)
    json.processing_deadline @payroll_run.instance_variable_get(:@processing_deadline)
    json.mailing_deadline @payroll_run.instance_variable_get(:@mailing_deadline)
    json.unpaid_weeks @payroll_run.instance_variable_get(:@unpaid_weeks)
    json.paid_weeks @payroll_run.instance_variable_get(:@paid_weeks)
  end
end
