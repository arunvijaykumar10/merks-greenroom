class CreateBankConfigs < ActiveRecord::Migration[8.0]
  def change
    create_table :bank_configs do |t|
      t.references :company, null: false, foreign_key: true, index: true
      t.string :bank_name
      t.string :account_number
      t.string :routing_number_ach
      t.string :routing_number_wire
      t.string :account_type
      t.string :ext_api_id_ach
      t.string :ext_api_id_wire
      t.boolean :authorized, default: false, null: false
      t.string :filling_status, default: 'incomplete', null: false
      t.boolean :active, default: true, null: false
      t.boolean :approved, default: false, null: false
      t.string :default_method, default: 'ach', null: false
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :bank_configs, %i[company_id active], unique: true, where: 'active = true'
    add_index :bank_configs, :ext_api_id_ach
    add_index :bank_configs, :ext_api_id_wire
  end
end
