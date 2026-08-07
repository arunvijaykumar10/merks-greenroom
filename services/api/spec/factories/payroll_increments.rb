FactoryBot.define do
  factory :payroll_increment do
    association :payroll_line_item
    association :payroll_employee, factory: :payroll_employee_with_engagement
    increment_type { 'media_fee' }
    description { 'Media usage fee' }
    rate { 50.0 }
    units { 1.0 }
    amount { 50.0 }
  end
end
