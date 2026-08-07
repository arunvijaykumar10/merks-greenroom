json.id @access_role.id
json.name @access_role.name
json.category @access_role.category
json.role_type @access_role.role_type
json.level @access_role&.level
json.union_association_id @access_role&.union_association_id
json.agreement_type @access_role.agreement_type
json.union_rules(@union_rules || []) do |rule|
  json.extract! rule, :id, :agreement_type, :effective_from, :rule_data
end
json.created_at @access_role.created_at
json.updated_at @access_role.updated_at
