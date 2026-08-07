class CreatePayeeAdjustments < ActiveRecord::Migration[8.0]
  def change
    create_table :payee_adjustments do |t|
      t.references :internal_payee_engagement, null: false, foreign_key: true

      t.string :adjustment_type # increment, deduction, or allowance
      t.string :category
      t.decimal :amount, precision: 10, scale: 2
      t.string :frequency, null: false
      t.string :cost_code
      t.date :effective_start_date, null: false
      t.date :effective_end_date

      t.timestamp :discarded_at

      t.timestamps
    end

    add_index :payee_adjustments, %i[internal_payee_engagement_id effective_start_date effective_end_date]
  end
end
