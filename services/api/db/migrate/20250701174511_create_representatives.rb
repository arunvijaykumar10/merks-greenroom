class CreateRepresentatives < ActiveRecord::Migration[8.0]
  def change
    create_table :representatives do |t|
      t.references :internal_payee_engagement, null: false, foreign_key: true
      t.references :payee, null: false, foreign_key: true
      t.string :email
      t.string :representative_type # values: agent, manager
      t.boolean :authorized_to_act, default: false, null: false
      t.boolean :check_authorization_received, default: false, null: false
      t.decimal :fee_rehearsal_percentage, precision: 5, scale: 2
      t.decimal :fee_performance_percentage, precision: 5, scale: 2
      t.timestamp :discarded_at
      t.timestamps
    end

    add_index :representatives, %i[internal_payee_engagement_id email representative_type],
              unique: true,
              where: 'discarded_at IS NULL',
              name: 'index_representatives_on_engagement_email_type'
  end
end
