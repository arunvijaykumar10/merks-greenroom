class CreateUserProfiles < ActiveRecord::Migration[8.0]
  def change
    create_table :user_profiles do |t|
      t.string :first_name
      t.string :last_name
      t.string :email
      t.timestamp :dob
      t.string :gender
      t.string :ssn
      t.string :phone_no
      t.string :legal_status
      t.boolean :super_admin, default: false, null: false
      t.boolean :active, default: false, null: false
      t.timestamp :discarded_at
      t.timestamps
    end
    add_index :user_profiles, %i[ssn email], unique: true
    add_index :user_profiles, :discarded_at
  end
end
