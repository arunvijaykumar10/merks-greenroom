FactoryBot.define do
  factory :tax_form do
    name { 'Form 941' }
    frequency { 'quarterly' }
    association :jurisdiction
  end
end
