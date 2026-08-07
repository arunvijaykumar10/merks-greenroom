FactoryBot.define do
  factory :notification do
    user_profile
    message { 'Test notification message' }
    notification_type { 'personal' }
    company_id { nil }
    read_at { nil }
  end
end
