class CreatePayrollUnionLineItems < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_union_line_items do |t|
      t.references :payroll_run, null: false, foreign_key: true
      t.references :payroll_line_item, null: false, foreign_key: true
      t.references :union_association, null: false, foreign_key: { to_table: :unions }
      t.references :payee, null: false, foreign_key: true
      t.string :job_title
      t.json :union_data, default: {}

      t.timestamps
    end

    add_index :payroll_union_line_items, %i[payroll_run_id union_association_id]
    add_index :payroll_union_line_items, %i[payroll_run_id payee_id]
  end
end
