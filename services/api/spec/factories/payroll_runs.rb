FactoryBot.define do
  factory :payroll_run do
    association :company
    sequence(:period_start) { |n| Date.current + (n * 7).days }
    period_end { period_start + 6.days }
    run_date { period_end + 1.day }
    pay_date { run_date }
    status { :draft }
    notes { 'Test payroll run' }
    payroll_type { 'regular' }

    after(:build) do |payroll_run|
      payroll_run.payroll_config ||= create(:payroll_config, company: payroll_run.company)
    end

    trait :off_cycle do
      payroll_type { 'off_cycle' }
      purpose { 'Missed payroll' }
      period_start { Date.current }
      period_end { Date.current }
      off_cycle_options do
        {
          'force_supplemental_withholding' => true,
          'apply_benefits' => false,
          'apply_post_tax_deductions' => false
        }
      end
    end

    trait :with_supplemental_withholding do
      off_cycle
      off_cycle_options do
        {
          'force_supplemental_withholding' => true,
          'apply_benefits' => false,
          'apply_post_tax_deductions' => false
        }
      end
    end

    trait :with_benefits do
      off_cycle
      purpose { 'Off-cycle with benefits' }
      off_cycle_options do
        {
          'force_supplemental_withholding' => false,
          'apply_benefits' => true,
          'apply_post_tax_deductions' => true
        }
      end
    end

    trait :correction do
      payroll_type { 'correction' }
      purpose { 'Correction for missed employee' }
    end
  end
end
