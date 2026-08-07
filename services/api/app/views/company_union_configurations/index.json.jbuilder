json.status 'success'
json.message 'Company union configurations retrieved successfully'

json.data do
  json.company_union_configurations @company_union_configurations do |config|
    json.extract! config, :id, :union_type, :union_name, :agreement_type, :agreement_type_level, :agreement_type_configuration, :active,
                  :approved, :created_at, :updated_at
    json.union_association_id Union.find_by(name: config.union_name)&.id if config.union_name.present?
  end
end
