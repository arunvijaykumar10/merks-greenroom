FactoryBot.define do
  factory :employer_contribution do
    association :payroll_line_item
    contribution_type { 'pension' }
    amount { 100.00 }

    trait :pension do
      contribution_type { 'pension' }
    end

    trait :health do
      contribution_type { 'health' }
    end

    trait :welfare do
      contribution_type { 'welfare' }
    end
  end
end
