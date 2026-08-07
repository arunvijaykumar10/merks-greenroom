FactoryBot.define do
  factory :company do
    sequence(:name) { |n| "Company-#{n}-#{Time.now.to_f}-#{SecureRandom.hex(4)}" }
    sequence(:code) { |n| "COMP-#{n}-#{SecureRandom.alphanumeric(4).upcase}" }
    company_type { %w[business individual].sample }
    sequence(:fein) { |n| "#{format('%02d', 10 + ((n + rand(1000)) % 90))}-#{format('%07d', ((n * 100) + rand(100)) % 10_000_000)}" }
    phone { Faker::PhoneNumber.phone_number }

    association :owned_by, factory: :user_profile
    association :tenant

    trait :approved do
      approved { true }
      approved_at { Time.current }
      association :approved_by, factory: :user_profile
    end

    trait :not_approved do
      approved { false }
      approved_at { nil }
      approved_by { nil }
    end

    trait :suspended do
      suspended { true }
    end

    trait :not_suspended do
      suspended { false }
    end

    trait :onboarded do
      approved { true }
    end
  end
end
