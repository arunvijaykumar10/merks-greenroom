class CreateYearEndForms < ActiveRecord::Migration[8.0]
  def change
    create_table :year_end_forms do |t|
      t.references :payee, null: false, foreign_key: true
      t.string :form_type, null: false # W2, 1099-NEC, 1099-MISC
      t.integer :tax_year, null: false
      t.string :irs_submission_id
      t.string :file_url
      t.timestamp :issued_at
      t.timestamps
    end

    add_index :year_end_forms, %i[payee_id tax_year form_type], unique: true
    add_index :year_end_forms, :tax_year
    add_index :year_end_forms, :form_type
  end
end
