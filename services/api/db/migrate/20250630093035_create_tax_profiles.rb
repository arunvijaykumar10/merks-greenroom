class CreateTaxProfiles < ActiveRecord::Migration[8.0]
  def change
    create_table :tax_profiles do |t|
      t.references :payee, null: false, foreign_key: true
      t.string :jurisdiction
      t.string :ext_api_id
      t.jsonb :form_parameters, default: {}, null: false
      t.string :form_url
      t.jsonb :form_data, default: {}, null: false
      t.boolean :active, default: true, null: false
      t.boolean :submitted, default: false, null: false
      t.timestamps
    end

    add_index :tax_profiles, :jurisdiction
  end
end
