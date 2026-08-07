class CreateEmailLogs < ActiveRecord::Migration[8.0]
  def change
    create_table :email_logs do |t|
      t.references :payee, null: false, foreign_key: true
      t.string :recipient_email, null: false
      t.string :cc_emails, array: true, default: []
      t.string :subject, null: false
      t.text :body
      t.string :message_id
      t.integer :status, default: 0
      t.integer :attachment_count, default: 0
      t.bigint :total_attachment_size, default: 0
      t.timestamp :sent_at
      t.timestamp :revoked_at
      t.text :error_message
      t.json :metadata

      t.timestamps
    end

    add_index :email_logs, :message_id, unique: true
    add_index :email_logs, :status
    add_index :email_logs, :sent_at
  end
end
