json.users @user_profiles do |user|
  json.extract! user, :id, :first_name, :last_name, :email, :phone_no, :legal_status, :created_at, :updated_at, :active
  json.full_name user.full_name
  json.minor user.minor?
  json.super_admin user.super_admin?
end

if @pagy
  json.pagination do
    json.count @pagy.count
    json.page @pagy.page
    json.limit @pagy.limit
    json.has_next @pagy.next.present?
  end
end
