FactoryBot.define do
  factory :business_profile do
    email { Faker::Internet.unique.email }
    company_name { Faker::Company.name }
    fein { "#{Faker::Number.number(digits: 2)}-#{Faker::Number.number(digits: 7)}" }
    association :primary_contact, factory: :user_profile
  end
end
