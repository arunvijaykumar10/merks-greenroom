class CreateCompanyTaxParameters < ActiveRecord::Migration[8.0]
  def change
    create_table :company_tax_parameters do |t|
      t.references :company, null: false, foreign_key: true
      t.string :ext_api_id
      t.jsonb :tax_param_details, default: {}, null: false
      t.string :tax_param_value
      t.timestamps
    end

    add_index :company_tax_parameters, :ext_api_id
  end
end
