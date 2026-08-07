class CreatePayees < ActiveRecord::Migration[8.0]
  def change
    create_table :payees do |t|
      t.references :payable, polymorphic: true, null: false
      t.string :payee_type, null: false, default: 'employee'
      t.string :ext_api_id
      t.boolean :is_rep, default: false, null: false
      t.date    :job_start_date
      t.date    :job_end_date
      t.boolean :onboarded, default: false, null: false
      t.jsonb   :i9_data, default: {}, null: false
      t.boolean :active, default: true, null: false
      t.timestamp :discarded_at
      t.references :work_location, null: true, foreign_key: true
      t.timestamps
    end

    add_index :payees, :payee_type
    add_index :payees, :ext_api_id
  end
end
