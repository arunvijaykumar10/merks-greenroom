FactoryBot.define do
  factory :union_summary do
    association :company
    association :payroll_run
    association :union
    pay_period_start { Date.current }
    pay_period_end { Date.current + 7.days }
    total_hours { 40.0 }
    gross_wages { 1000.0 }
    total_deductions { 100.0 }
    employer_fringes { 200.0 }
    employees_count { 1 }
    net_pay_total { 900.0 }
  end
end
