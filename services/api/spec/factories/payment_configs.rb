FactoryBot.define do
  factory :payment_config do
    association :paymentable, factory: :payee
    payment_method { 'direct_deposit' }
    bank_name { 'Test Bank' }
    routing_number { '123456789' }
    account_type { 'checking' }
    bank_account_number { '987654321' }
    account_holder_name { JOHN_DOE }

    trait :check_payment do
      payment_method { 'check' }
      bank_name { nil }
      routing_number { nil }
      bank_account_number { nil }
      account_holder_name { nil }

      after(:create) do |payment_config|
        create(:address, address_type: 'primary', addressable: payment_config)
      end
    end
  end
end
