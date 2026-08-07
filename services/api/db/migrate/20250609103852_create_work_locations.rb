class CreateWorkLocations < ActiveRecord::Migration[8.0]
  def change
    create_table :work_locations do |t|
      t.string :name, null: false
      t.string :ext_api_id
      t.text :description
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :work_locations, :discarded_at
    add_index :work_locations, :ext_api_id
  end
end
