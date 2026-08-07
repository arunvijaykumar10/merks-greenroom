# Load all role types
require_relative 'seeds/administrator_roles'
require_relative 'seeds/non_union_roles'
require_relative 'seeds/union_config'
require_relative 'seeds/cost_codes'
require_relative 'seeds/salary_adjustment_categories'
require_relative 'seeds/work_locations'

# Create super admin user profile
super_admin = UserProfile.create!(
  first_name: 'Super',
  last_name: 'Admin',
  email: 'admin@trackc.com',
  super_admin: true,
  active: true
)

# Create tenant with super admin user
Tenant.create!(
  name: 'Trackc',
  code: 'ACC-TRACKC-FCd1Zm',
  user_profile: super_admin
)
Rails.logger.debug 'Seeded initial data successfully.'
