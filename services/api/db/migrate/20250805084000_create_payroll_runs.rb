class CreatePayrollRuns < ActiveRecord::Migration[8.0]
  def change
    create_table :payroll_runs do |t|
      t.references :company, null: false, foreign_key: true
      t.references :payroll_config, null: false, foreign_key: true
      t.date :period_start, null: false
      t.date :period_end, null: false
      t.date :pay_date, null: false
      t.date :run_date, null: false
      t.string :frequency
      t.string :ext_api_id
      t.string :payroll_type, null: false, default: 'regular'
      # To inherit attributes from a related payroll run
      t.references :related_payroll, foreign_key: { to_table: :payroll_runs }
      t.string :status, null: false, default: 'draft'
      t.text :notes
      t.text :purpose
      t.jsonb :off_cycle_options, default: {}
      t.decimal :total_gross_wages, precision: 12, scale: 2, default: 0
      t.decimal :total_deductions, precision: 12, scale: 2, default: 0
      t.decimal :total_taxes, precision: 12, scale: 2, default: 0
      t.decimal :total_net_pay, precision: 12, scale: 2, default: 0
      t.decimal :processing_fee, precision: 12, scale: 2, default: 0
      t.decimal :postage_fee, precision: 12, scale: 2, default: 0
      t.integer :checks_count, default: 0
      t.date :debit_date
      t.timestamp :processed_at
      t.timestamp :discarded_at
      t.boolean :is_adjustment_run, default: false, null: false
      t.references :adjusts_for, foreign_key: { to_table: :payroll_runs }
      t.timestamps
    end

    add_index :payroll_runs, :period_start
    add_index :payroll_runs, :period_end
    add_index :payroll_runs, :run_date
    add_index :payroll_runs, :status
    add_index :payroll_runs, :payroll_type
    add_index :payroll_runs, :frequency
    add_index :payroll_runs, :is_adjustment_run
    add_index :payroll_runs, :discarded_at
    add_index :payroll_runs, :off_cycle_options, using: :gin
  end
end
