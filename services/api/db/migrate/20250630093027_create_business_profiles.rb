class CreateBusinessProfiles < ActiveRecord::Migration[8.0]
  def change
    create_table :business_profiles do |t|
      t.string  :company_name
      t.string  :fein
      t.string :email
      t.references :primary_contact, null: true, foreign_key: { to_table: :user_profiles }
      t.timestamp :discarded_at
      t.timestamps
    end
    add_index :business_profiles, %i[company_name fein email], unique: true
    add_index :business_profiles, :discarded_at
  end
end
