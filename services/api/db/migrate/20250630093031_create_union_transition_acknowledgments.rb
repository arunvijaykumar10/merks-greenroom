class CreateUnionTransitionAcknowledgments < ActiveRecord::Migration[8.0]
  def change
    create_table :union_transition_acknowledgments do |t|
      t.references :company, null: false, foreign_key: true
      t.references :payee, null: false, foreign_key: true
      t.json :acknowledged, default: { union: false, pay_rate: false, increment: false }
      t.references :acknowledged_by, foreign_key: { to_table: :user_profiles }
      t.datetime :acknowledged_at

      t.timestamps
    end

    add_index :union_transition_acknowledgments, %i[company_id payee_id], unique: true
  end
end
