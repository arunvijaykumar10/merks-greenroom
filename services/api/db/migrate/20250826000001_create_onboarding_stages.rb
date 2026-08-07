class CreateOnboardingStages < ActiveRecord::Migration[8.0]
  def change
    create_table :onboarding_stages do |t|
      t.references :stageable, polymorphic: true, null: false # Company, Payee, Payroll
      t.string :stage_key, null: false                        # e.g., "company_details", "bank_config"
      t.string :status, null: false, default: 'pending'       # pending, completed, skipped
      t.jsonb :metadata, default: {}                          # extra info, e.g., reviewer notes
      t.references :updated_by, foreign_key: { to_table: :user_profiles }
      t.timestamp :completed_at
      t.timestamp :skipped_at
      t.timestamp :started_at
      t.timestamps
    end

    add_index :onboarding_stages, %i[stageable_type stageable_id stage_key], unique: true,
                                                                             name: 'index_onboarding_stages_uniqueness'
  end
end
