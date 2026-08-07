class CreateTaxFilings < ActiveRecord::Migration[8.0]
  def change
    create_table :tax_filings do |t|
      t.references :company, null: false, foreign_key: true
      t.string :ext_api_id, null: false
      t.jsonb :filing_data, default: {}, null: false
      t.string :filing_type, null: false
      t.timestamps
    end
    add_index :tax_filings, :ext_api_id, unique: true
    add_index :tax_filings, :filing_type
  end
end
