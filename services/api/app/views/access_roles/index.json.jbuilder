json.access_roles @access_roles do |access_role|
  json.id access_role.id
  json.name access_role.name
  json.category access_role.category
  json.role_type access_role.role_type
  json.level access_role.level
  json.union_id access_role.union_id
  json.agreement_types access_role.agreement_types
  json.union_rules access_role.union_rule_versions.active do |rule|
    json.extract! rule, :id, :agreement_type, :effective_from, :rule_data
  end
  json.created_at access_role.created_at
  json.updated_at access_role.updated_at
end
