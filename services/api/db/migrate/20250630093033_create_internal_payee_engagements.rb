class CreateInternalPayeeEngagements < ActiveRecord::Migration[8.0]
  def change
    create_table :internal_payee_engagements do |t|
      t.references :payee, null: false, foreign_key: true
      t.jsonb :benefits, default: {}, null: false
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :internal_payee_engagements, :discarded_at
  end
end
