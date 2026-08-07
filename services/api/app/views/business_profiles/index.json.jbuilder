json.business_profiles @business_profiles do |business_profile|
  json.extract! business_profile, :id, :company_name, :email, :fein, :created_at, :updated_at
  if business_profile.primary_contact
    json.primary_contact do
      json.extract! business_profile.primary_contact, :id, :first_name, :last_name, :email
    end
  end
  primary_address = business_profile.addresses.find_by(address_type: 'primary')
  json.address_line_1 primary_address&.address_line_1
  json.address_line_2 primary_address&.address_line_2
  json.city primary_address&.city
  json.state primary_address&.state
  json.country primary_address&.country
  json.zip_code primary_address&.zip_code
end
