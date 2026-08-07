class CreateSalaryAdjustmentCategories < ActiveRecord::Migration[8.0]
  def change
    create_table :salary_adjustment_categories do |t|
      t.string :name, null: false
      t.string :code, null: false
      t.string :category_type # performance, overage, royalty, etc
      t.boolean :active, default: true, null: false
      t.timestamps
    end

    add_index :salary_adjustment_categories, :code, unique: true
    add_index :salary_adjustment_categories, :category_type
  end
end
