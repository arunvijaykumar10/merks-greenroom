FactoryBot.define do
  factory :payee_child_trust_config do
    association :internal_payee_engagement
    trust_percentage { 25 }
    trust_name { 'Child Trust Fund' }
    beneficiary_name { 'John Doe Jr.' }

    trait :minimum_percentage do
      trust_percentage { 15 }
    end

    trait :maximum_percentage do
      trust_percentage { 100 }
    end

    trait :with_payment_config do
      after(:create) do |config|
        create(:payment_config, paymentable: config)
      end
    end
  end
end
