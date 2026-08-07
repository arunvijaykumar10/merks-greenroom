class CreateNotificationPreferences < ActiveRecord::Migration[8.0]
  def change
    create_table :notification_preferences do |t|
      t.references :user_profile, null: false
      t.jsonb :settings, default: {}
      t.timestamps
    end

    add_index :notification_preferences, :user_profile_id, unique: true unless index_exists?(:notification_preferences,
                                                                                             :user_profile_id)
  end
end
