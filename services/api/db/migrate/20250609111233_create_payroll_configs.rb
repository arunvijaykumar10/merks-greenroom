class CreatePayrollConfigs < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_configs do |t|
      t.references :company, null: false, foreign_key: { to_table: :companies }, index: true
      t.string :frequency
      t.string :period
      t.string :ext_api_id
      t.string :calculation_mode, default: 'in_arrears'
      t.date :start_date
      t.string :check_start_number
      t.string :check_delivery_preference
      t.string :filling_status, default: 'incomplete'
      t.timestamp :discarded_at
      t.boolean :auto_process, default: false, null: false
      t.boolean :active, default: true, null: false
      t.boolean :approved, null: false, default: false
      t.timestamps
    end

    add_index :payroll_configs, :calculation_mode
    add_index :payroll_configs, :check_delivery_preference
  end
end
