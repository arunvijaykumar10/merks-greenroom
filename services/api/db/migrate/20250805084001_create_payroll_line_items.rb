class CreatePayrollLineItems < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_line_items do |t|
      # Polymorphic association to PayrollEmployee, PayrollThirdParty, or PayrollOneTimePayee
      t.references :payrollable, polymorphic: true, null: false

      # JSON data for categorized display
      t.jsonb :line_item_data, default: {}
      t.string :category # Union Name, Department, Contractor, Vendor, Agent, Manager, Child Trust, One Time Bills
      t.string :subcategory # For further classification if needed
      t.string :ext_api_id

      # New boolean column to track payment status
      t.boolean :paid, default: false, null: false

      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :payroll_line_items, %i[payrollable_type payrollable_id]
    add_index :payroll_line_items, :category
    add_index :payroll_line_items, :discarded_at
    add_index :payroll_line_items, :paid
  end
end
