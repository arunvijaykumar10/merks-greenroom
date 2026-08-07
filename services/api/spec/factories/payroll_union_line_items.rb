FactoryBot.define do
  factory :payroll_union_line_item do
    association :payroll_run
    association :payroll_line_item
    association :payee
    association :union_association, factory: :union
    job_title { 'Actor' }
    union_data do
      {
        'amount' => 1000.0,
        'status' => 'draft',
        'dues_2_5_percent' => 25.0,
        'health' => 150.0,
        'pensions_6_percent' => 60.0,
        'k401_1_percent' => 10.0,
        'k401_3_percent' => 30.0,
        'deferral_rate' => 3.0
      }
    end
  end
end
