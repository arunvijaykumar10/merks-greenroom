json.status 'success'
json.message @message

json.data do
  json.extract! @bank_config, :id, :bank_name, :account_type, :authorized, :routing_number_ach, :routing_number_wire, :ext_api_id_ach, :ext_api_id_wire,
                :account_number, :active, :approved, :default_method, :created_at, :updated_at
end
