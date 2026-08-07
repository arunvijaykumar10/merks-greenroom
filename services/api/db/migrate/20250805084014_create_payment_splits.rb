class CreatePaymentSplits < ActiveRecord::Migration[8.0]
  def change
    create_table :payment_splits do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.references :payee, foreign_key: true
      t.decimal :amount, precision: 12, scale: 2, null: false
      t.decimal :percentage, precision: 5, scale: 2
      t.string :description
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :payment_splits, :discarded_at
  end
end
