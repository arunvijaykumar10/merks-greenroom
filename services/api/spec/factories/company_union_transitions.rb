# frozen_string_literal: true

FactoryBot.define do
  factory :company_union_transition do
    association :company
    status { 'pending' }
    target_union { true }
    started_at { Time.current }
    effective_start_date { Date.current }
    effective_end_date { nil }

    trait :pending do
      status { 'pending' }
    end

    trait :complete do
      status { 'complete' }
    end

    trait :stable do
      status { 'stable' }
      completed_at { Time.current }
      effective_end_date { Date.current }
      discarded_at { Time.current }
    end

    trait :to_union do
      target_union { true }
    end

    trait :to_non_union do
      target_union { false }
    end

    trait :with_effective_dates do
      effective_start_date { Date.current }
      effective_end_date { Date.current + 30.days }
    end
  end
end
