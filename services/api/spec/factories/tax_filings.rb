FactoryBot.define do
  factory :tax_filing do
    association :company
    filing_type { 'Q1' }
    due_at { DateTime.new(Date.current.year, 4, 11) }
  end
end
