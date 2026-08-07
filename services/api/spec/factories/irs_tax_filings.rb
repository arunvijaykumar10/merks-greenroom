FactoryBot.define do
  factory :irs_tax_filing do
    year { 2024 }
    quarter { 1 }
    status { 'pending' }
    payees_count { 10 }
    association :tax_form
    association :company
  end
end
