FactoryBot.define do
  factory :payroll_employee_third_party_association do
    association :payroll_employee
    association :payroll_third_party
    association_type { 'agent_commission' }
    percentage { 10.0 }

    trait :agent_commission do
      association_type { 'agent_commission' }
      percentage { 10.0 }
    end

    trait :manager_commission do
      association_type { 'manager_commission' }
      percentage { 15.0 }
    end

    trait :child_trust do
      association_type { 'child_trust' }
      percentage { 20.0 }
    end
  end
end
