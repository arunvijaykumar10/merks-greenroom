FactoryBot.define do
  factory :representative do
    association :internal_payee_engagement
    email { 'representative@example.com' }
    representative_type { 'agent' }
    authorized_to_act { true }
    check_authorization_received { false }
    fee_rehearsal_percentage { 10.0 }
    fee_performance_percentage { 15.0 }

    trait :manager do
      representative_type { 'manager' }
      fee_rehearsal_percentage { 5.0 }
      fee_performance_percentage { 10.0 }
    end

    trait :authorized do
      authorized_to_act { true }
      check_authorization_received { true }
    end
  end
end
