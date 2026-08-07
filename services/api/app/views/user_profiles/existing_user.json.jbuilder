json.users do
  json.array! @user_profiles do |user_profile|
    primary_address = user_profile.addresses.find_by(address_type: 'primary')
    json.id user_profile.id
    json.first_name user_profile.first_name
    json.last_name user_profile.last_name
    json.gender user_profile.gender
    json.dob user_profile.dob
    json.ssn user_profile.ssn
    json.email user_profile.email
    json.phone_no user_profile.phone_no
    json.address_1 primary_address&.address_line_1
    json.address_2 primary_address&.address_line_2
    json.city primary_address&.city
    json.state primary_address&.state
    json.zip_code primary_address&.zip_code
  end
end
