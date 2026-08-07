FactoryBot.define do
  factory :salary_adjustment_category do
    sequence(:name) { |n| "Performance Bonus #{n}" }
    sequence(:code) { |n| "PERF#{n}" }
    category_type { 'performance' }
    active { true }
  end
end
