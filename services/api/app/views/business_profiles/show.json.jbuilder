json.business_profile do
  json.extract! @business_profile, :id, :email, :company_name, :fein, :created_at, :updated_at
  if @business_profile.primary_contact
    json.primary_contact do
      json.extract! @business_profile.primary_contact, :id, :first_name, :last_name, :email
    end
  end
  json.addresses @business_profile.addresses do |address|
    json.extract! address, :id, :address_line_1, :address_line_2, :city, :state, :zip_code, :country, :address_type
  end
end
