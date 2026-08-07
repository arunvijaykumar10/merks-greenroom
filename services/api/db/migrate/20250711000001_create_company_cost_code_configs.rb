class CreateCompanyCostCodeConfigs < ActiveRecord::Migration[7.0]
  def change
    create_table :company_cost_code_configs do |t|
      t.string :code_type, null: false, default: 'boilerplate'
      t.jsonb :data, null: false, default: {}
      t.references :company, foreign_key: true, index: true

      t.timestamps
    end

    add_index :company_cost_code_configs, %i[company_id code_type], unique: true
  end
end
