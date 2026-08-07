class CreateUnions < ActiveRecord::Migration[8.0]
  def change
    create_table :unions do |t|
      t.string :name, null: false
      t.string :code, null: false
      t.timestamps
    end
  end
end
