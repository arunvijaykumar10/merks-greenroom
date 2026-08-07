json.status 'success'
json.message 'Audit logs retrieved successfully'

json.data do
  json.audit_logs @audit_logs do |audit_log|
    json.extract! audit_log, :id, :entity_type, :entity_id, :action, :timestamp
    json.changed_by_id audit_log.changed_by
    json.change_details audit_log.change_details
  end
end
