class CreatePayrollEmployees < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_employees do |t|
      t.references :payroll_run, null: false, foreign_key: true
      t.references :payee, null: false, foreign_key: true
      t.references :selected_pay_rate, null: true, foreign_key: { to_table: :payee_pay_rates }
      t.references :payroll_line_item, null: true, foreign_key: true

      # Pay calculation
      t.decimal :base_rate, precision: 12, scale: 2, null: false
      t.decimal :base_units, precision: 12, scale: 2, default: 1.0
      t.integer :hours
      t.string :rate_type, null: false # hourly, daily, weekly
      t.string :calculation_context, default: 'current_period' # current_period, catch_up

      # Totals (calculated)
      t.decimal :gross_base, precision: 12, scale: 2, default: 0
      t.decimal :total_increments, precision: 12, scale: 2, default: 0
      t.decimal :total_allowances, precision: 12, scale: 2, default: 0
      t.decimal :total_reimbursements, precision: 12, scale: 2, default: 0
      t.decimal :total_salary_adjustments, precision: 12, scale: 2, default: 0
      t.decimal :total_gross_wages, precision: 12, scale: 2, default: 0
      t.decimal :union_pretax_deductions, precision: 12, scale: 2, default: 0
      t.decimal :representatives_deductions, precision: 12, scale: 2, default: 0
      t.decimal :total_pre_tax_deductions, precision: 12, scale: 2, default: 0
      t.decimal :total_post_tax_deductions, precision: 12, scale: 2, default: 0
      t.decimal :taxable_income, precision: 12, scale: 2, default: 0
      t.decimal :total_taxes, precision: 12, scale: 2, default: 0
      t.decimal :net_pay, precision: 12, scale: 2, default: 0

      # Employer fringe totals
      t.decimal :total_employer_fringes, precision: 12, scale: 2, default: 0
      t.decimal :health_fund_contribution, precision: 12, scale: 2, default: 0
      t.decimal :pension_contribution, precision: 12, scale: 2, default: 0
      t.decimal :match_401k_contribution, precision: 12, scale: 2, default: 0
      t.decimal :fica_match_contribution, precision: 12, scale: 2, default: 0
      t.decimal :medicare_match_contribution, precision: 12, scale: 2, default: 0
      t.jsonb :external_api_tax_breakdown, default: {}

      # Classification
      t.string :union_name
      t.string :department

      t.timestamps
    end

    add_index :payroll_employees, %i[payroll_run_id payee_id], unique: true
    add_index :payroll_employees, :union_name
    add_index :payroll_employees, :department
  end
end
