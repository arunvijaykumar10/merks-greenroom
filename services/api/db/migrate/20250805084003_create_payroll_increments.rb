class CreatePayrollIncrements < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_increments do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.references :payroll_employee, null: false, foreign_key: true
      t.string :increment_type, null: false
      t.string :description
      t.decimal :rate, precision: 12, scale: 5, null: false
      t.decimal :units, precision: 12, scale: 5, null: false
      t.decimal :amount, precision: 12, scale: 5, null: false
      t.string :cost_code
      t.string :class_code
      t.timestamps
    end

    add_index :payroll_increments, :increment_type
  end
end
