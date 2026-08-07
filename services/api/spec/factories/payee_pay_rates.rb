FactoryBot.define do
  factory :payee_pay_rate do
    association :internal_payee_engagement
    amount { 25.0 }
    period { 'hourly' }
    cost_code { 'CC001' }
    earning_code { 'EC001' }
    classification { 'other' }

    trait :weekly do
      amount { 1000.0 }
      period { 'weekly' }
    end

    trait :monthly do
      amount { 4000.0 }
      period { 'monthly' }
    end
  end
end
