FactoryBot.define do
  factory :company_cost_code_config do
    code_type { 'custom' }
    data do
      [
        {
          'id' => 1,
          'code_number' => '100',
          'code_class' => 'Production',
          'expense_name' => 'Camera',
          'expense_description' => 'Camera equipment'
        },
        {
          'id' => 2,
          'code_number' => '200',
          'code_class' => 'Post-Production',
          'expense_name' => 'Editing',
          'expense_description' => 'Editing services'
        }
      ]
    end

    association :company, factory: :company

    trait :boilerplate do
      code_type { 'boilerplate' }
      company { nil }
    end

    trait :custom do
      code_type { 'custom' }
    end

    trait :empty do
      data { [] }
    end
  end
end
