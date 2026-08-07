class CreateNotifications < ActiveRecord::Migration[8.0]
  def change
    create_table :notifications do |t|
      t.references :user_profile, null: false, foreign_key: true
      t.string :message, null: false
      t.string :notification_type
      t.integer :company_id
      t.timestamp :read_at
      t.timestamps
    end

    add_index :notifications, :notification_type
    add_index :notifications, :company_id
  end
end
