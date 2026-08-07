class CreateTaxWithholdings < ActiveRecord::Migration[8.0]
  def change
    create_table :tax_withholdings do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.string :jurisdiction, null: false
      t.string :tax_type, null: false
      t.decimal :rate, precision: 5, scale: 4
      t.decimal :amount, precision: 12, scale: 2, null: false
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :tax_withholdings, %i[jurisdiction tax_type]
    add_index :tax_withholdings, :discarded_at
  end
end
