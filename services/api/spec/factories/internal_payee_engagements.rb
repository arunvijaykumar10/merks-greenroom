FactoryBot.define do
  factory :internal_payee_engagement do
    association :payee

    trait :with_union_config do
      after(:create) do |engagement|
        create(:payee_union_config, internal_payee_engagement: engagement)
      end
    end
  end
end
