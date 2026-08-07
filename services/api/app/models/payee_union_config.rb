class PayeeUnionConfig < ApplicationRecord
  include Discard::Model

  belongs_to :internal_payee_engagement
  belongs_to :union_association, class_name: 'Union', optional: true
  belongs_to :job_title, class_name: 'AccessRole', optional: true
  after_create :create_audit
  after_update :update_audit

  validate :union_code_in_department

  scope :effective_on, ->(date) { where('effective_start_date IS NULL OR effective_start_date <= ?', date) }
  scope :current_for_date, ->(date) { effective_on(date).order(effective_start_date: :desc) }
  scope :active_records, -> { where.not(effective_start_date: nil).where(effective_end_date: nil) }

  def mandatory_fields?
    job_title_id.present? && (!is_union_member? || union_association.present?)
  end

  private

  def union_code_in_department
    return if union_association.blank? || !is_union_member? || !job_title_id.present?

    errors.add(:job_title, 'must be associated with the selected union') unless job_title&.union_association&.code == union_association.code
  end

  def create_audit
    AuditLogService.create_log(
      entity_type: 'Payee',
      entity_id: internal_payee_engagement.payee.id,
      action: :updated,
      changed_by: Current.user_profile&.id,
      change_details: {
        action: 'union_config_created',
        union_id: union_association_id,
        job_title_id: job_title_id,
        is_union_member: is_union_member?,
        company_name: internal_payee_engagement.payee.company_name
      }
    )
  end

  def update_audit
    changes_to_log = saved_changes.except('updated_at')
    return if changes_to_log.blank?

    AuditLogService.create_log(
      entity_type: 'Payee',
      entity_id: internal_payee_engagement.payee.id,
      action: :updated,
      changed_by: Current.user_profile&.id,
      change_details: {
        'action' => 'union_config_updated',
        'changes' => changes_to_log.transform_values(&:last),
        'company_name' => internal_payee_engagement.payee.company_name
      }
    )
  end
end
