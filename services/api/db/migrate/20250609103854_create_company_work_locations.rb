class CreateCompanyWorkLocations < ActiveRecord::Migration[8.0]
  def change
    create_table :company_work_locations do |t|
      t.references :company, null: false, foreign_key: true
      t.references :work_location, null: false, foreign_key: true
      t.string :ext_api_id
      t.timestamps
    end

    add_index :company_work_locations, %i[company_id work_location_id], unique: true
    add_index :company_work_locations, :ext_api_id
  end
end
