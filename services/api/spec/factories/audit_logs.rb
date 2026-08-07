FactoryBot.define do
  factory :audit_log do
    entity_type { 'Company' }
    entity_id { 1 }
    action { :created }
    timestamp { Time.current }
    association :user, factory: :user_profile
  end
end
