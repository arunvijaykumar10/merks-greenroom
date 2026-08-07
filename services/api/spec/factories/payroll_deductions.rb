FactoryBot.define do
  factory :payroll_deduction do
    association :payroll_line_item
    association :payroll_employee
    deduction_category { 'pre_tax' }
    deduction_type { '401k' }
    rate { 0.05 }
    class_code { '401K' }
    is_catch_up { false }
    source { 'default' }
  end
end
