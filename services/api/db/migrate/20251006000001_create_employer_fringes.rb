class CreateEmployerFringes < ActiveRecord::Migration[8.0]
  def change
    create_table :employer_fringes do |t|
      t.references :payroll_line_item, null: false, foreign_key: true
      t.string :fringe_type, null: false # 'health_fund', 'pension', '401k_match', 'fica_match', 'medicare_match'
      t.decimal :rate, precision: 12, scale: 5 # percentage or flat amount
      t.decimal :calculated_amount, precision: 12, scale: 2
      t.string :calculation_basis # 'gross_wages', 'base_rate', 'flat_amount', 'employee_tax_match'
      t.string :union_name # for tracking which union rules apply
      t.string :source, default: 'internal', null: false # 'internal' or 'checkhq'
      t.timestamps
    end

    add_index :employer_fringes, %i[payroll_line_item_id fringe_type]
    add_index :employer_fringes, :source
  end
end
