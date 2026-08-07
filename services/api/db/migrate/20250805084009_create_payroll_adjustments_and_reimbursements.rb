class CreatePayrollAdjustmentsAndReimbursements < ActiveRecord::Migration[8.0]
  def change
    # User-defined salary adjustments
    create_table :payroll_salary_adjustments do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.references :payroll_employee, null: false, foreign_key: true
      t.references :salary_adjustment_category, null: false, foreign_key: true
      t.decimal :rate, precision: 12, scale: 5, null: false # +750 or -750
      t.decimal :units, precision: 12, scale: 5, null: false
      t.decimal :amount, precision: 12, scale: 5, null: false, default: 0
      t.jsonb :prorate_data, null: false, default: {}
      t.string :cost_code
      t.string :class_code
      t.timestamps
    end

    # Allowances for payroll employees
    create_table :payroll_allowances do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.references :payroll_employee, null: false, foreign_key: true
      t.string :allowance_type, null: false
      t.string :description
      t.decimal :amount, precision: 12, scale: 5, default: 1
      t.string :cost_code
      t.string :class_code
      t.timestamps
    end

    # Reimbursements with document upload support (polymorphic)
    create_table :payroll_reimbursements do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.references :reimbursable, polymorphic: true, null: false
      t.string :reimbursement_type, null: false
      t.string :description
      t.decimal :amount, precision: 12, scale: 5, null: false
      t.string :cost_code
      t.string :class_code
      t.timestamps
    end

    # Unified deductions table
    create_table :payroll_deductions do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.references :payroll_employee, null: false, foreign_key: true
      t.string :deduction_category, null: false # pre_tax, post_tax, union_dues, garnishment, agent_fee, benefit
      t.string :deduction_type, null: false # 401k, health_insurance, union_dues, child_support
      t.decimal :rate, precision: 12, scale: 5, null: false
      t.decimal :units, precision: 12, scale: 5, null: false, default: 1
      t.decimal :amount, precision: 12, scale: 5, null: false, default: 0
      t.string :cost_code
      t.string :class_code
      t.boolean :is_catch_up, default: false, null: false # retro adjustment in same-week mode
      t.string :source, default: 'custom'
      t.timestamps
    end

    # Add reference from payroll_increments to payroll_salary_adjustments
    add_reference :payroll_increments, :payroll_salary_adjustment, foreign_key: true

    # Indexes
    add_index :payroll_salary_adjustments, :cost_code
    add_index :payroll_salary_adjustments, :class_code
    add_index :payroll_allowances, :allowance_type
    add_index :payroll_reimbursements, :reimbursement_type
    add_index :payroll_deductions, :deduction_category
    add_index :payroll_deductions, :deduction_type
  end
end
