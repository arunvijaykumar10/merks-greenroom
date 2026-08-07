class CreateFringeCosts < ActiveRecord::Migration[8.0]
  def change
    create_table :fringe_costs do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.string :category, null: false # vacation, workers_comp, payroll_fee
      t.decimal :amount, precision: 12, scale: 2, null: false
      t.decimal :rate, precision: 5, scale: 4
      t.text :description
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :fringe_costs, :category
    add_index :fringe_costs, :discarded_at
  end
end
