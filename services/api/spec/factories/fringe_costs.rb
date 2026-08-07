FactoryBot.define do
  factory :fringe_cost do
    association :payroll_line_item
    category { 'vacation' }
    amount { 50.00 }

    trait :vacation do
      category { 'vacation' }
    end

    trait :workers_comp do
      category { 'workers_comp' }
    end

    trait :payroll_fee do
      category { 'payroll_fee' }
    end
  end
end
