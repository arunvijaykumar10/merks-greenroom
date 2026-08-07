json.status 'success'
json.message 'Employee roles retrieved successfully'

json.data do
  json.union_roles @union_roles do |role|
    json.extract! role, :id, :name, :category, :role_type, :level, :union_association_id, :agreement_type, :created_at, :updated_at

    union_rules = role.union_rule_versions.active
    if @company_union_config&.agreement_type_level.present?
      union_rules = union_rules.where(level: @company_union_config.agreement_type_level)
    end

    json.union_rules union_rules do |rule|
      json.extract! rule, :id, :agreement_type, :effective_from, :rule_data
    end
  end

  json.non_union_roles @non_union_roles do |role|
    json.extract! role, :id, :name, :category, :role_type, :level, :union_association_id, :agreement_type, :created_at, :updated_at
    json.union_rules []
  end
end
