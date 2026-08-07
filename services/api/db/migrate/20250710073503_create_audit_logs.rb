class CreateAuditLogs < ActiveRecord::Migration[8.0]
  def change
    create_table :audit_logs do |t|
      t.string :entity_type, null: false
      t.bigint :entity_id, null: false
      t.integer :action, null: false
      t.bigint :changed_by
      t.jsonb :change_details, default: {}, null: false
      t.timestamp :timestamp, null: false, default: -> { 'CURRENT_TIMESTAMP' }

      t.timestamps
    end

    add_index :audit_logs, %i[entity_type entity_id]
    add_index :audit_logs, :changed_by
  end
end
