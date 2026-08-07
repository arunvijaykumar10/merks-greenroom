FactoryBot.define do
  factory :external_company_member do
    association :company
    association :business_profile
    association :user_profile
    association :access_role, factory: :access_role
    member_type { 'loanout' }
  end
end
