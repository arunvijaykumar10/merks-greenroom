json.status 'success'
json.message 'Audit log retrieved successfully'

json.data do
  json.audit_log do
    json.extract! @audit_log, :id, :entity_type, :entity_id, :action, :timestamp
    json.changed_by_id @audit_log.changed_by
    json.change_details @audit_log.change_details
  end
end
