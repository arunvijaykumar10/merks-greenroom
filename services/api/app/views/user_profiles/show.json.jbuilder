json.user do
  json.extract! @user, :id, :first_name, :last_name, :email, :phone_no, :legal_status, :created_at, :updated_at, :active
  json.dob @user.dob&.strftime('%Y-%m-%d')
  json.full_name @user.full_name
  json.minor @user.minor?
  json.super_admin @user.super_admin?
  json.addresses @user.addresses do |address|
    json.extract! address, :id, :address_line_1, :address_line_2, :city, :state, :zip_code, :country, :address_type
  end
end

if @company.present?
  json.last_accessed_company do
    json.extract! @company, :id, :name, :code, :company_type, :approved, :onboarded
    json.last_accessed_at @last_company_access.updated_at
  end
end

if @role.present?
  json.role do
    json.extract! @role, :id, :name, :role_type, :category
    json.is_admin @role.role_type == 'admin'
  end
end
