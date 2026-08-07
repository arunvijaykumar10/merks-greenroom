FactoryBot.define do
  factory :access_role do
    sequence(:name) { |n| "Role #{n}" }
    category { 'union' }
    role_type { 'employee' }

    trait :admin do
      sequence(:name) { |n| "Admin Role #{n}" }
      category { nil }
      role_type { 'admin' }
    end

    trait :employee do
      sequence(:name) { |n| "Employee Role #{n}" }
      category { 'union' }
      role_type { 'employee' }
    end

    trait :employee_actor do
      sequence(:name) { |n| "Actor #{n}" }
      category { 'union' }
      role_type { 'employee' }
    end
  end
end
