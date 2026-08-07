class CreateUnionRuleVersions < ActiveRecord::Migration[8.0]
  def change
    create_table :union_rule_versions do |t|
      t.references :union_association, null: false, foreign_key: { to_table: :unions }
      t.references :access_role, null: false, foreign_key: true
      t.string :agreement_type, null: false # Production Contract, LORT, SPT
      t.string :category # weekly_increment, non_weekly_compensation, benefit, leave_policy, minimum_salary
      t.jsonb :rule_data, default: {} # Complete rule data with headers as keys
      t.date :effective_from, null: false
      t.date :effective_until
      t.string :level # Tier, Musical, Dramatic
      t.boolean :active, default: true, null: false
      t.timestamp :discarded_at
      t.timestamps
    end

    # Composite index for efficient rule lookups
    add_index :union_rule_versions,
              %i[union_association_id access_role_id agreement_type effective_from],
              name: 'idx_union_rules_lookup'

    # Index for active rules
    add_index :union_rule_versions, %i[active effective_from]
  end
end
