FactoryBot.define do
  factory :payroll_allowance do
    association :payroll_line_item
    association :payroll_employee
    allowance_type { %w[meal_allowance travel_allowance housing_allowance].sample }
    description { 'Test allowance' }
    amount { 100.00 }
    cost_code { '5102' }
    class_code { '5000' }
  end
end
