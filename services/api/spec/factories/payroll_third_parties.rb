FactoryBot.define do
  factory :payroll_third_party do
    association :payroll_run
    association :payee
    third_party_type { 'vendor' }
    amount { 100.0 }
    purpose { 'services' }

    trait :contractor do
      third_party_type { 'contractor' }
      purpose { 'bill_payment' }
    end

    trait :agent do
      third_party_type { 'agent' }
      purpose { 'commission' }
      percentage { 10.0 }
      association :source_payee, factory: :payee
    end

    trait :manager do
      third_party_type { 'manager' }
      purpose { 'commission' }
      percentage { 15.0 }
      association :source_payee, factory: :payee
    end
  end
end
