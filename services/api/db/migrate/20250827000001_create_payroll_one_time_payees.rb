class CreatePayrollOneTimePayees < ActiveRecord::Migration[7.1]
  def change
    create_table :payroll_one_time_payees do |t|
      # Associations
      t.references :payroll_run, null: false, foreign_key: true

      # Compliance
      t.string :company_name, null: false
      t.string :ein, null: false # Basic W-9 info

      # Payment Instructions
      t.string :account_number
      t.string :routing_number
      t.string :bank_name

      # Payment Details
      t.decimal :amount, precision: 12, scale: 2
      t.string :cost_code # e.g. union code or GL code
      t.string :class_name # e.g. production/classification

      t.integer :created_by, null: false

      t.timestamps
    end

    add_index :payroll_one_time_payees, [:ein]
  end
end
