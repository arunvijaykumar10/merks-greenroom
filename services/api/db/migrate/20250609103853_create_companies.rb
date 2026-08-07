class CreateCompanies < ActiveRecord::Migration[8.0]
  def change
    create_table :companies do |t|
      t.references :owned_by, null: false, foreign_key: { to_table: :user_profiles }
      t.references :approved_by, foreign_key: { to_table: :user_profiles }
      t.references :tenant, null: false, foreign_key: { to_table: :tenants }
      t.integer :work_location_ids, array: true, default: []
      t.references :addresses, foreign_key: { to_table: :addresses }
      t.string :name
      t.string :code
      t.string :company_type
      t.string :company_sub_type
      t.string :fein
      t.string :phone
      t.string :ext_api_id
      t.string :signature_type, default: 'single'
      t.date :production_end_date
      t.boolean :onboarded, default: false, null: false
      t.timestamp :discarded_at
      t.timestamp :approved_at
      t.string :filling_status, default: 'incomplete'
      t.boolean :approved, null: false, default: false
      t.boolean :suspended, null: false, default: false
      t.boolean :bank_authorized, null: false, default: false
      t.boolean :filing_authorized, null: false, default: false
      t.boolean :has_class_codes, null: false, default: true
      t.jsonb :audit_log, default: {}
      t.timestamps
    end

    add_index :companies, %i[name fein], unique: true
    add_index :companies, :code, unique: true
    add_index :companies, :discarded_at
    add_index :companies, :work_location_ids, using: 'gin'
    add_index :companies, :suspended
  end
end
