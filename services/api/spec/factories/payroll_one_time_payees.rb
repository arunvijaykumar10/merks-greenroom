FactoryBot.define do
  factory :payroll_one_time_payee do
    association :payroll_run
    company_name { 'Test Company' }
    ein { '12-3456789' }
    account_number { '1234567890' }
    routing_number { '021000021' }
    bank_name { 'Test Bank' }
    amount { 1500.00 }
    cost_code { 'TEST-001' }
    class_name { 'Production' }
    created_by { 1 }
  end
end
