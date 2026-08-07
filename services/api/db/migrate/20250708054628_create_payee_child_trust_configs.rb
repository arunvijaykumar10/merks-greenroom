class CreatePayeeChildTrustConfigs < ActiveRecord::Migration[8.0]
  def change
    create_table :payee_child_trust_configs do |t|
      t.references :internal_payee_engagement, null: false, foreign_key: true

      t.string :trust_name
      t.string :beneficiary_name
      t.decimal :trust_percentage, precision: 5, scale: 2, default: 15 # Default 15% trust percentage for child trust accounts
      t.date :effective_date
      t.date :termination_date
      t.timestamp :discarded_at
      t.timestamps
    end
  end
end
