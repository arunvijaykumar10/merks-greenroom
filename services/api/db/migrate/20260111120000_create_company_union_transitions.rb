# frozen_string_literal: true

class CreateCompanyUnionTransitions < ActiveRecord::Migration[8.1]
  def change
    create_table :company_union_transitions do |t|
      t.references :company, null: false, foreign_key: true, index: true
      t.string :status, null: false, default: 'pending'
      t.boolean :target_union, null: false, comment: 'true = transitioning TO union, false = transitioning to non-union'
      t.datetime :started_at
      t.date :effective_start_date, comment: 'Start date when transition becomes effective'
      t.date :effective_end_date, comment: 'End date when transition becomes effective'
      t.datetime :completed_at, comment: 'When transition status changed to stable'
      t.datetime :discarded_at, index: true, comment: 'Soft delete timestamp for completed transitions'

      t.timestamps
    end

    # Composite index for finding active transitions
    add_index :company_union_transitions, %i[company_id status], name: 'index_company_union_transitions_on_company_and_status'

    # Index for finding non-discarded records
    add_index :company_union_transitions, %i[company_id discarded_at], name: 'index_company_union_transitions_on_company_and_discarded'

    # Add check constraint for valid status values
    execute <<-SQL.squish
      ALTER TABLE company_union_transitions
      ADD CONSTRAINT check_union_transition_status
      CHECK (status IN ('pending', 'complete', 'stable'));
    SQL

    # Add database comments
    execute <<-SQL.squish
      COMMENT ON TABLE company_union_transitions IS
        'Tracks history of union status transitions for companies';

      COMMENT ON COLUMN company_union_transitions.status IS
        'Transition status: pending (waiting for acknowledgments), complete (ready to finalize), stable (finalized and discarded)';

      COMMENT ON COLUMN company_union_transitions.target_union IS
        'Direction of transition: true = moving to union, false = moving to non-union';
    SQL
  end
end
