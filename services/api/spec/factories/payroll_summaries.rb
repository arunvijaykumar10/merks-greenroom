FactoryBot.define do
  factory :payroll_summary do
    association :payroll_run

    summary_data do
      {
        payroll_run: {
          id: payroll_run.id,
          period_start: payroll_run.period_start,
          period_end: payroll_run.period_end,
          frequency: payroll_run.frequency,
          status: payroll_run.status,
          payday: payroll_run.paydate
        },
        summary: {},
        department_totals: []
      }
    end
  end
end
