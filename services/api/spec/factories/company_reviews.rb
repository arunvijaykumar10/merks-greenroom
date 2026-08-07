FactoryBot.define do
  factory :company_review do
    association :company
    status { %w[draft submitted in_review approved changes_requested].sample }
    reviewed_at { nil }
    review_notes { nil }
    association :reviewed_by, factory: :user_profile

    trait :draft do
      status { 'draft' }
      reviewed_by { nil }
    end

    trait :submitted do
      status { 'submitted' }
      reviewed_by { nil }
    end

    trait :in_review do
      status { 'in_review' }
      reviewed_at { Time.current }
    end

    trait :approved do
      status { 'approved' }
      reviewed_at { Time.current }
    end

    trait :changes_requested do
      status { 'changes_requested' }
      reviewed_at { Time.current }
      review_notes { 'Changes needed' }
    end
  end
end
