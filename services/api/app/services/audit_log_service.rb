class AuditLogService
  def self.create_log(entity_type:, entity_id:, action:, changed_by:, change_details:)
    AuditLog.create!(
      entity_type: entity_type,
      entity_id: entity_id,
      action: action,
      changed_by: changed_by,
      timestamp: Time.current,
      change_details: change_details
    )
  end
end
