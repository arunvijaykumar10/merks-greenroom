FactoryBot.define do
  factory :year_end_form do
    association :payee
    form_type { 'W2' }
    tax_year { 2023 }

    trait :w2 do
      form_type { 'W2' }
    end

    trait :nec_1099 do
      form_type { '1099-NEC' }
    end

    trait :misc_1099 do
      form_type { '1099-MISC' }
    end

    trait :issued do
      issued_at { Time.current }
    end

    trait :pending do
      issued_at { nil }
    end
  end
end
