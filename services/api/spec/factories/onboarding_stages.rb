FactoryBot.define do
  factory :onboarding_stage do
    association :stageable, factory: :company
    sequence(:stage_key) { |n| "stage_#{n}" }
    status { 'pending' }
    metadata { {} }
    association :updated_by, factory: :user_profile, strategy: :build

    trait :completed do
      status { 'completed' }
      completed_at { Time.current }
    end

    trait :skipped do
      status { 'skipped' }
      skipped_at { Time.current }
    end

    trait :bank_config do
      sequence(:stage_key) { |n| "bank_config_#{n}" }
    end

    trait :payroll_details do
      sequence(:stage_key) { |n| "payroll_details_#{n}" }
    end

    trait :union_config do
      sequence(:stage_key) { |n| "union_config_#{n}" }
    end

    trait :signature_setup do
      stage_key { 'signature_setup' }
    end

    trait :cost_codes do
      stage_key { 'cost_codes' }
    end

    trait :invite_admins do
      stage_key { 'invite_admins' }
    end
  end
end
