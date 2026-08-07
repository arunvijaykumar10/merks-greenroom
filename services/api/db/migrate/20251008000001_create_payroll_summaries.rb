class CreatePayrollSummaries < ActiveRecord::Migration[8.0]
  def change
    return if table_exists?(:payroll_summaries)

    create_table :payroll_summaries do |t|
      t.references :payroll_run, null: false, foreign_key: true, index: { unique: true }
      t.jsonb :summary_data, default: {}

      t.timestamps
    end
  end
end
