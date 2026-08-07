FactoryBot.define do
  factory :payee_union_config do
    association :internal_payee_engagement
    is_union_member { false }
    department { union_association.present? ? "#{union_association.code} Department" : 'General Department' }

    trait :union_member do
      is_union_member { true }
      association :union_association, factory: :union
      department { "#{union_association.code} Department" }
    end

    trait :non_union_member do
      is_union_member { false }
      union_association { nil }
    end
  end
end
