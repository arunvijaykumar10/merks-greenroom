FactoryBot.define do
  factory :payroll_reimbursement do
    payroll_line_item do
      payroll_run = build(:payroll_run)
      payroll_run.save(validate: false)
      payroll_employee = build(:payroll_employee, payroll_run: payroll_run)
      payroll_employee.save(validate: false)
      create(:payroll_line_item, payrollable: payroll_employee)
    end
    association :reimbursable, factory: :payroll_employee
    reimbursement_type { %w[travel_expense meal_expense equipment_expense].sample }
    description { 'Test reimbursement' }
    amount { 150.00 }
    cost_code { '5007' }
    class_code { '5000' }
  end
end
