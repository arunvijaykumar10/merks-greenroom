FactoryBot.define do
  factory :payroll_salary_adjustment do
    association :payroll_line_item, factory: :payroll_line_item_with_engagement
    association :salary_adjustment_category
    rate { 100.0 }
    units { 1 }
    cost_code { 'TEST' }
    class_code { 'A' }
  end
end
