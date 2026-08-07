class CreateAddresses < ActiveRecord::Migration[8.0]
  def change
    create_table :addresses do |t|
      t.string :address_type
      t.string :address_line_1
      t.string :address_line_2
      t.string :city
      t.string :state
      t.string :zip_code
      t.string :country, default: 'US'
      t.timestamp :active_from, null: false
      t.timestamp :active_until
      t.references :addressable, polymorphic: true, index: true
      t.timestamps
    end
  end
end
