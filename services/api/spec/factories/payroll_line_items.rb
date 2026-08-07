FactoryBot.define do
  factory :payroll_line_item do
    NON_UNION_CATEGORY = 'Non-Union'.freeze

    association :payrollable, factory: :payroll_employee
    category { NON_UNION_CATEGORY }
    line_item_data { {} }

    trait :employee do
      association :payrollable, factory: :payroll_employee
      category { NON_UNION_CATEGORY }
    end

    trait :third_party do
      association :payrollable, factory: :payroll_third_party
      category { 'Contractor' }
    end

    trait :one_time_payee do
      association :payrollable, factory: :payroll_one_time_payee
      category { 'One Time Bills' }
    end

    factory :payroll_line_item_with_engagement do
      association :payrollable, factory: :payroll_employee_with_engagement
      category { NON_UNION_CATEGORY }
    end
  end
end
