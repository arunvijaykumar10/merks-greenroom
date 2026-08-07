FactoryBot.define do
  factory :payroll_employee do
    association :payroll_run
    association :payee
    base_rate { 25.0 }
    rate_type { 'hourly' }
    base_units { 40.0 }
    calculation_context { 'current_period' }
    department { 'General' }
    total_salary_adjustments { 0.0 }

    trait :union_member do
      union_name { 'AEA' }
      department { nil }
    end

    trait :catch_up do
      calculation_context { 'catch_up' }
    end

    factory :payroll_employee_with_engagement do
      association :payee, :complete_employee

      after(:create) do |employee|
        engagement = employee.payee.internal_payee_engagement
        create(:internal_payee_engagement, payee: employee.payee) if engagement.nil?
      end
    end
  end
end
