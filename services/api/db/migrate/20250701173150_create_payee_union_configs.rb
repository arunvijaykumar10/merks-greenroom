class CreatePayeeUnionConfigs < ActiveRecord::Migration[8.0]
  def change
    create_table :payee_union_configs do |t|
      t.references :internal_payee_engagement, null: false, foreign_key: true
      t.references :union_association, foreign_key: { to_table: :unions }
      t.references :job_title, foreign_key: { to_table: :access_roles }

      t.boolean :is_union_member, null: false, default: false
      t.string :role
      t.string :department
      t.date :effective_start_date
      t.date :effective_end_date
      t.timestamp :discarded_at
      t.timestamps
    end
    add_index :payee_union_configs,
              %i[internal_payee_engagement_id effective_start_date effective_end_date],
              name: 'index_payee_union_configs_on_engagement_and_effective_date'
  end
end
