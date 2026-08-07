class CreateExternalCompanyMembers < ActiveRecord::Migration[7.0]
  def change
    create_table :external_company_members do |t|
      t.references :company, null: false, foreign_key: true
      t.references :business_profile, null: false, foreign_key: true
      t.references :access_role, foreign_key: { to_table: :access_roles }, index: true
      t.references :user_profile, foreign_key: true
      t.references :primary_contact, foreign_key: { to_table: :user_profiles }
      t.string :ext_api_id
      t.string :member_type
      t.timestamp :discarded_at
      t.timestamps
    end
  end
end
