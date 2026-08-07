class CreateGeneratedReports < ActiveRecord::Migration[8.0]
  def change
    create_table :generated_reports do |t|
      t.references :company, null: false, foreign_key: true, index: true
      t.references :document, null: true, foreign_key: true, index: true
      t.string :code, null: false
      t.string :report_name, null: false
      t.string :report_type, null: false, default: 'payroll-register'
      t.date :start_date, null: false
      t.date :end_date, null: false
      t.string :status, default: 'processing'
      t.timestamps
    end

    add_index :generated_reports, :code, unique: true
    add_index :generated_reports,
              %i[company_id report_type start_date end_date],
              name: 'idx_reports_lookup'

    add_reference :documents, :generated_report, null: true, foreign_key: true, index: true
  end
end
