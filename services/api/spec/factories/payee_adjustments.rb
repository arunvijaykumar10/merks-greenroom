FactoryBot.define do
  factory :payee_adjustment do
    association :internal_payee_engagement
    adjustment_type { 'deduction' }
    amount { 100.0 }
    frequency { 'weekly' }
    category { nil }

    trait :allowance do
      adjustment_type { 'allowance' }
      category { 'meal' }
    end

    trait :bonus do
      adjustment_type { 'bonus' }
      frequency { 'monthly' }
    end

    trait :increment do
      adjustment_type { 'increment' }
      category { 'overtime' }
    end

    trait :deduction do
      adjustment_type { 'deduction' }
      category { 'tax' }
    end
  end
end
