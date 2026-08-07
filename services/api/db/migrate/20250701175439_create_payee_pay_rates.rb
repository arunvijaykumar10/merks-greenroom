class CreatePayeePayRates < ActiveRecord::Migration[8.0]
  def change
    create_table :payee_pay_rates do |t|
      t.references :internal_payee_engagement, null: false, foreign_key: true

      t.decimal :amount, precision: 10, scale: 2
      t.string :period # Consider using enum: hourly, daily, weekly, monthly, yearly
      t.decimal :hourly_rate, precision: 10, scale: 2
      t.string :cost_code
      t.string :earning_code
      t.date :effective_start_date, null: true
      t.date :effective_end_date

      # Only two allowed: "default" or "other"
      t.string :classification, null: false, default: 'other'

      t.timestamp :discarded_at
      t.timestamps
    end

    # Enforce at most one active default per engagement (excluding discarded records)
    add_index :payee_pay_rates,
              [:internal_payee_engagement_id],
              unique: true,
              where: "classification = 'default' AND discarded_at IS NULL AND effective_end_date IS NULL",
              name: 'index_unique_default_pay_rate_per_engagement'

    # Prevent duplicate pay rate combinations
    add_index :payee_pay_rates,
              %i[internal_payee_engagement_id amount period earning_code cost_code],
              unique: true,
              where: 'discarded_at IS NULL',
              name: 'index_unique_pay_rate_combination'

    add_index :payee_pay_rates, %i[internal_payee_engagement_id effective_start_date effective_end_date]
  end
end
