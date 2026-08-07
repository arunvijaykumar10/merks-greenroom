FactoryBot.define do
  factory :work_location do
    name { 'Test Office' }
    description { 'Test office location' }

    trait :with_address do
      after(:create) do |work_location|
        create(:address,
               addressable: work_location,
               address_type: 'primary',
               address_line_1: '123 Test St',
               city: 'Test City',
               state: 'NY',
               zip_code: '10001',
               country: 'US',
               active_from: Time.current)
      end
    end

    trait :ny_office do
      name { 'New York Office' }
      description { 'Main office location in New York' }

      after(:create) do |work_location|
        create(:address,
               addressable: work_location,
               address_type: 'primary',
               address_line_1: '630 Ninth Ave, Set 401',
               city: 'New York',
               state: 'NY',
               zip_code: '10036',
               country: 'US',
               active_from: Time.current)
      end
    end
  end
end
