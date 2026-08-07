class CreateTaxComplianceSchema < ActiveRecord::Migration[8.0]
  def change
    # Jurisdictions: Federal, NY, NJ, etc.
    create_table :jurisdictions do |t|
      t.string :name, null: false # e.g., "Federal", "New York"
      t.string :jurisdiction_type, null: false, default: 'state' # "federal" or "state"

      t.timestamps
    end

    # Tax forms: definition of the form (not the actual filing)
    create_table :tax_forms do |t|
      t.string :name, null: false        # e.g., "Form 941"
      t.string :frequency, null: false   # "quarterly", "yearly"
      t.references :jurisdiction, null: false, foreign_key: true
      t.text :description

      t.timestamps
    end

    # Tax filings: actual instance of filing (e.g., 941 for Q1 2025)
    create_table :irs_tax_filings do |t|
      t.references :tax_form, null: false, foreign_key: true
      t.references :company, null: false, foreign_key: { to_table: :companies }, index: true

      # Filing period
      t.integer :year, null: false # e.g., 2025
      t.integer :quarter # 1–4 for quarterly; NULL for yearly
      t.integer :payees_count

      # Status
      t.string :status, default: 'pending' # pending, filed, paid, late, etc.
      t.date :filed_on
      t.date :submission_date

      t.timestamps
    end
  end
end
