require 'open-uri'

def demo_signature_io
  StringIO.new('dummy signature data')
end

def demo_pdf_io
  StringIO.new("%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n174\n%%EOF")
end

namespace :demo do
  desc 'Setup complete demo data with proper validations'
  task setup: :environment do
    puts '🚀 Creating demo data with proper validations...'

    # Create users with Cognito
    owner = create_user_with_cognito(
      first_name: 'John',
      last_name: 'Producer',
      email: 'producer@example.com'
    )

    # Create company through service
    company = create_company_via_service(owner)

    # Create payees through controllers
    create_demo_payees(company)

    # Create second company for review
    review_owner = create_user_with_cognito(
      first_name: 'Jane',
      last_name: 'Director',
      email: 'director@example.com'
    )

    create_review_company(review_owner)

    # Create all additional companies under director@example.com
    create_union_company_for_user(review_owner, 'Union Theater Co', 'UTC001')
    create_union_company_for_user(review_owner, 'Broadway Union Productions', 'BUP002')
    create_non_union_company_for_user(review_owner, 'Independent Theater Group', 'ITG003')
    create_non_union_company_for_user(review_owner, 'Community Playhouse', 'CPH004')

    puts '✅ Demo setup complete!'
    puts 'Login with: producer@example.com / Password123! (1 company with payees)'
    puts 'Login with: director@example.com / Password123! (5 companies: Theater Sample Productions, Union Theater Co, Broadway Union Productions, Independent Theater Group, Community Playhouse)'
  end

  def create_user_with_cognito(attributes)
    UserProfile.find_or_create_by(email: attributes[:email]) do |user|
      user.assign_attributes(attributes.merge(active: true))
    end

    # create_cognito_user(user_profile)
  end

  def get_aws_credentials
    if ENV['AWS_ACCESS_KEY_ID'].present?
      Rails.logger.info 'Using provided AWS access key credentials'
      Aws::Credentials.new(ENV['AWS_ACCESS_KEY_ID'], ENV.fetch('AWS_SECRET_ACCESS_KEY', nil))
    else
      begin
        Rails.logger.info 'Attempting to use ECS credentials'
        Aws::ECSCredentials.new
      rescue StandardError => e
        Rails.logger.warn "Instance profile credentials failed: #{e.message}"
        nil
      end
    end
  end

  def create_cognito_user(user_profile)
    return if ENV['COGNITO_USER_POOL_ID'].blank?

    begin
      credentials = if ENV['AWS_ACCESS_KEY_ID'].present?
                      Aws::Credentials.new(ENV['AWS_ACCESS_KEY_ID'], ENV.fetch('AWS_SECRET_ACCESS_KEY', nil))
                    else
                      begin
                        Aws::ECSCredentials.new
                      rescue StandardError
                        nil
                      end
                    end

      raise 'No AWS credentials available' unless credentials

      cognito_service = CognitoService.new(
        user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil),
        credentials: credentials,
        region: ENV['AWS_REGION'] || 'us-east-1'
      )

      # Delete existing user if exists
      if cognito_service.user_exists?(user_profile.email)
        cognito_service.client.admin_delete_user({
                                                   user_pool_id: cognito_service.user_pool_id,
                                                   username: user_profile.email
                                                 })
      end

      # Create user with permanent password
      cognito_service.invite_user(
        user_profile.email,
        {
          email: user_profile.email,
          email_verified: 'true',
          given_name: user_profile.first_name,
          family_name: user_profile.last_name
        },
        {
          temporary_password: 'TempPass123!',
          message_action: 'SUPPRESS'
        }
      )

      # Set permanent password
      cognito_service.client.admin_set_user_password({
                                                       user_pool_id: cognito_service.user_pool_id,
                                                       username: user_profile.email,
                                                       password: 'Password123!',
                                                       permanent: true
                                                     })

      puts "✓ Created Cognito user: #{user_profile.email}"
    rescue StandardError => e
      puts "⚠ Cognito creation failed: #{e.message}"
    end
  rescue StandardError
    puts '⚠ AWS credentials not found, skipping Cognito'
  end

  def complete_onboarding_stages(company, owner)
    # Complete all required stages
    Company::REQUIRED_STAGES.each do |stage_key|
      stage = company.onboarding_stages.find_or_create_by(stage_key: stage_key) do |s|
        s.status = 'pending'
        s.updated_by = owner
      end

      stage.update!(
        status: 'completed',
        completed_at: Time.current,
        updated_by: owner
      )
    end

    # Skip optional stages
    Company::OPTIONAL_STAGES.each do |stage_key|
      stage = company.onboarding_stages.find_or_create_by(stage_key: stage_key) do |s|
        s.status = 'pending'
        s.updated_by = owner
      end

      stage.update!(
        status: 'skipped',
        skipped_at: Time.current,
        updated_by: owner
      )
    end

    puts '✓ Completed all onboarding stages'
  end

  def complete_all_onboarding_stages(company, owner)
    # Complete all required and optional stages using correct stage keys
    all_stages = Company::REQUIRED_STAGES + Company::OPTIONAL_STAGES

    all_stages.each do |stage_key|
      stage = company.onboarding_stages.find_or_create_by(stage_key: stage_key) do |s|
        s.status = 'pending'
        s.updated_by = owner
      end

      stage.update!(
        status: 'completed',
        completed_at: Time.current,
        updated_by: owner
      )
    end

    puts '✓ Completed all onboarding stages'
  end

  def create_company_via_service(owner)
    # Use existing tenant
    tenant = Tenant.find_by(code: 'ACC-TRACKC-FCd1Zm')

    # Create company with backdated creation
    company_start_date = 3.months.ago
    company = Company.find_or_create_by(code: 'BSP001') do |c|
      c.name = 'Broadway Sample Productions'
      c.company_type = 'production'
      c.fein = '12-3456789'
      c.phone = '5553330123'
      c.owned_by = owner
      c.tenant = tenant
    end

    IrsTaxFilingSeeder.seed_for_company(company)

    # Backdate company creation
    company.save! if company.new_record?
    company.update_columns(created_at: company_start_date, updated_at: company_start_date)

    # Create company member for owner with admin role
    admin_role = AccessRole.find_by(role_type: 'admin') || AccessRole.first
    company_member = CompanyMember.find_or_create_by(profile: owner, company: company) do |member|
      member.invited_at = company_start_date
      member.joined_at = company_start_date + 1.minute
      member.access_role = admin_role
    end
    company_member.save! if company_member.new_record?
    company_member.update_columns(created_at: company_start_date, updated_at: company_start_date)

    # Create address
    Address.find_or_create_by(addressable: company, address_type: 'primary') do |addr|
      addr.address_line_1 = '123 Broadway'
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10001'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Assign seeded work location to the company
    seeded_work_location = WorkLocation.first
    company.update!(work_location_ids: [seeded_work_location.id]) if seeded_work_location

    # Create company configurations
    create_company_configs_with_past_dates(company, company_start_date)

    # Create union configuration for main company (union since it has union employees)
    create_union_configs(company)

    # Complete all onboarding stages for producer
    complete_all_onboarding_stages(company, owner)

    # Approve company
    approve_company(company, owner, company_start_date)

    company
  end

  def create_review_company(owner)
    # Use existing tenant
    tenant = Tenant.find_by(code: 'ACC-TRACKC-FCd1Zm')

    # Create company with backdated creation
    company_start_date = 4.months.ago
    company = Company.find_or_create_by(code: 'TSP002') do |c|
      c.name = 'Theater Sample Productions'
      c.company_type = 'Corporation'
      c.fein = '98-7654321'
      c.phone = '5553330456'
      c.owned_by = owner
      c.tenant = tenant
    end
    IrsTaxFilingSeeder.seed_for_company(company)
    # Backdate company creation
    company.save! if company.new_record?
    company.update_columns(created_at: company_start_date, updated_at: company_start_date)

    # Create company member for owner with admin role
    admin_role = AccessRole.find_by(role_type: 'admin') || AccessRole.first
    company_member = CompanyMember.find_or_create_by(profile: owner, company: company) do |member|
      member.invited_at = company_start_date
      member.joined_at = company_start_date + 1.minute
      member.access_role = admin_role
    end
    company_member.save! if company_member.new_record?
    company_member.update_columns(created_at: company_start_date, updated_at: company_start_date)

    # Create address
    Address.find_or_create_by(addressable: company, address_type: 'primary') do |addr|
      addr.address_line_1 = '456 Theater Ave'
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10002'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Assign seeded work location to the company
    seeded_work_location = WorkLocation.first
    company.update!(work_location_ids: [seeded_work_location.id]) if seeded_work_location

    # Create company configurations
    create_company_configs_with_past_dates(company, company_start_date)
    create_non_union_configs(company)

    # Complete onboarding stages
    complete_onboarding_stages(company, owner)

    # Approve company
    approve_company(company, owner, company_start_date)

    company
  end

  def create_company_configs_with_past_dates(company, company_start_date)
    # Bank configuration
    bank_config = BankConfig.find_or_create_by(company: company) do |config|
      config.bank_name = 'Wells Fargo Bank'
      config.account_number = '987654321'
      config.routing_number_ach = '121000248'
      config.routing_number_wire = '121000248'
      config.account_type = 'checking'
      config.authorized = true
      config.active = true
    end
    bank_config.update_columns(created_at: company_start_date, updated_at: company_start_date) if bank_config.persisted?

    # Payroll configuration with proper settings
    payroll_config = PayrollConfig.find_or_create_by(company: company) do |config|
      config.frequency = 'weekly'
      config.period = 'in_arrears'
      config.start_date = company_start_date
      config.check_start_number = 1001
      config.calculation_mode = 'in_arrears'
      config.active = true
    end
    payroll_config.update_columns(created_at: company_start_date, updated_at: company_start_date) if payroll_config.persisted?

    # Upload signature
    create_company_signature(company)

    puts '✓ Created company configurations'

    # Cost code configuration
    create_cost_code_config(company)
  end

  def approve_company(company, owner, company_start_date)
    # Update company review to approved status
    company_review = company.company_review
    if company_review
      company_review.update!(
        status: 'approved',
        review_notes: 'Demo setup - auto approved',
        reviewed_by_id: owner.id,
        submitted_at: company_start_date,
        reviewed_at: company_start_date
      )
      company_review.update_columns(created_at: company_start_date, updated_at: company_start_date)
      puts '✓ Updated company review to approved'
    end

    # Approve the company
    begin
      CompanyApprovalJob.perform_now(company.id)
      company.reload
      if company.approved?
        puts "✓ Approved company via job: #{company.name}"
      else
        puts '⚠ Company approval job ran but company not approved'
      end
    rescue StandardError => e
      puts "❌ Company approval job failed: #{e.message}"
      # Fallback to direct approval
      company.update!(approved: true)
      puts '✓ Approved company directly as fallback'
    end
  end

  def create_demo_payees(company)
    # Set current context for controllers
    Current.company = company

    # Create 4 employees with union configurations (Principal Actor)
    create_employee_payee(company, 'Jane', 'Actor', 'jane.actor@example.com', with_child_trust: true)
    create_employee_payee(company, 'Tom', 'Singer', 'tom.singer@example.com', with_agent: true, with_manager: true)
    create_employee_payee(company, 'Lisa', 'Dancer', 'lisa.dancer@example.com', with_agent: true)
    create_employee_payee(company, 'Mark', 'Lead', 'mark.lead@example.com', with_agent: true, with_manager: true, with_child_trust: true)

    # Create 1 non-union employee
    create_non_union_employee(company, 'Alex', 'Newcomer', 'alex.newcomer@example.com')

    # Create employee who also acts as agent for other employees
    create_employee_agent(company, 'Sarah', 'Agent-Actor', 'sarah.agentactor@example.com')

    # Create 2 contractors (1 individual, 1 entity)
    create_contractor_payee(company, 'Mike', 'Director', 'mike.director@example.com')
    create_contractor_entity(company, 'Anna Choreography LLC', 'anna@choreographyllc.com')

    # Create 2 loan-outs
    create_loanout_payee(company, 'Sarah Performer Inc.', 'sarah@sarahperformer.com')
    create_loanout_payee(company, 'David Productions LLC', 'david@davidproductions.com')

    # Create 2 vendors (1 individual, 1 entity)
    create_vendor_individual(company, 'John', 'Vendor', 'john.vendor@example.com')
    create_vendor_entity(company, 'Stage Lighting Rentals LLC', 'rentals@stagelighting.com')

    puts '✅ Created payees:'
    puts '  - 4 union employees (Jane, Tom, Lisa, Mark)'
    puts '  - 1 non-union employee (Alex)'
    puts '  - 1 employee-agent (Sarah)'
    puts '  - 2 contractors (Mike individual, Anna Choreography LLC entity)'
    puts '  - 2 loan-outs (Sarah Performer Inc., David Productions LLC)'
    puts '  - 2 vendors (John individual, Stage Lighting Rentals LLC entity)'
    puts '✅ Total: 12 payees with various configurations'
  end

  def create_employee_payee(company, first_name, last_name, email, with_agent: false, with_manager: false, with_child_trust: false)
    # Calculate job start date based on company creation
    company_start = company.created_at || 3.months.ago
    job_start_date = company_start + rand(0..30).days
    # Create user profile
    employee_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(20..50).years.ago
      user.legal_status = 'citizen'
      user.active = true
    end

    # Create address
    Address.find_or_create_by(addressable: employee_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = '456 Actor Ave'
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10002'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create company member with Principal Actor union role
    principal_actor_role = AccessRole.find_by(name: 'Principal Actor', category: 'union') || AccessRole.find_by(role_type: 'employee')
    company_member = CompanyMember.find_or_create_by(profile: employee_profile, company: company) do |member|
      member.invited_at = company_start
      member.joined_at = company_start + 1.minute
      member.access_role = principal_actor_role
    end
    company_member.save! if company_member.new_record?

    # Create payee with proper validation
    payee = Payee.find_or_create_by(payable: company_member) do |p|
      p.payee_type = 'employee'
      p.job_start_date = job_start_date
      p.work_location = company.work_locations.first
      p.i9_data = {
        'document_number' => '123456789',
        'document_issuing_authority' => 'DHS',
        'not_expired' => 'true'
      }
    end

    # Backdate payee creation
    payee.save! if payee.new_record?
    payee.update_columns(created_at: job_start_date, updated_at: job_start_date)

    # Create complete employee setup with multiple pay rates and adjustments
    create_employee_details(payee, with_agent: with_agent, with_manager: with_manager, with_child_trust: with_child_trust)

    # Update onboarded status
    payee.update!(onboarded: true)

    puts "✅ Created employee: #{first_name} #{last_name}"
    payee
  end

  def create_contractor_payee(company, first_name, last_name, email)
    # Calculate job start date based on company creation
    company_start = company.created_at || 3.months.ago
    job_start_date = company_start + rand(15..45).days
    # Similar pattern for contractor...
    contractor_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(25..55).years.ago
      user.active = true
    end

    # Create address for contractor profile
    Address.find_or_create_by(addressable: contractor_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Contractor St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10003'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create company member with contractor role
    contractor_role = AccessRole.find_by(role_type: 'contractor') || AccessRole.find_by(name: 'Director')
    company_member = CompanyMember.find_or_create_by(profile: contractor_profile, company: company) do |member|
      member.invited_at = job_start_date
      member.joined_at = job_start_date + 1.minute
      member.access_role = contractor_role
    end
    company_member.save! if company_member.new_record?

    payee = Payee.find_or_create_by(payable: company_member) do |p|
      p.payee_type = 'contractor'
      p.job_start_date = job_start_date
      p.work_location = company.work_locations.first
    end

    # Backdate payee creation
    payee.save! if payee.new_record?
    payee.update_columns(created_at: job_start_date, updated_at: job_start_date)

    # Create contractor details
    create_contractor_details(payee)

    # Update onboarded status
    payee.update!(onboarded: true)

    puts "✅ Created contractor: #{first_name} #{last_name}"
    payee
  end

  def create_mid_week_employee(company, first_name, last_name, email)
    # Create user profile
    employee_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(20..50).years.ago
      user.legal_status = 'citizen'
      user.active = true
    end

    # Create address
    Address.find_or_create_by(addressable: employee_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} New Employee St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10003'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create company member with employee role
    employee_role = AccessRole.find_by(role_type: 'employee') || AccessRole.find_by(name: 'Actor')
    company_member = CompanyMember.find_or_create_by(profile: employee_profile, company: company) do |member|
      member.invited_at = Time.current
      member.joined_at = Time.current
      member.access_role = employee_role
    end

    # Create payee with mid-week start date (Wednesday of last week)
    mid_week_start = 1.week.ago.beginning_of_week + 2.days # Wednesday of last week
    payee = Payee.find_or_create_by(payable: company_member) do |p|
      p.payee_type = 'employee'
      p.job_start_date = mid_week_start
      p.i9_data = {
        'document_number' => '123456789',
        'document_issuing_authority' => 'DHS',
        'not_expired' => 'true'
      }
    end

    # Backdate payee creation
    payee.save! if payee.new_record?
    payee.update_columns(created_at: mid_week_start, updated_at: mid_week_start)

    # Create complete employee setup with multiple pay rates
    create_employee_details(payee)

    # Create onboarding documents
    create_onboarding_documents(payee)

    # Update onboarded status
    payee.update!(onboarded: true)

    puts "✅ Created mid-week joining employee: #{first_name} #{last_name} (starts #{payee.job_start_date})"
    payee
  end

  def create_loanout_payee(company, company_name, email)
    # Calculate job start date based on company creation
    company_start = company.created_at || 3.months.ago
    job_start_date = company_start + rand(20..50).days

    # Generate random individual name
    first_names = %w[Sarah David Michael Jessica Robert Emily]
    last_names = %w[Johnson Williams Brown Davis Miller Wilson]
    first_name = first_names.sample
    last_name = last_names.sample

    # Create user profile for the individual behind the loanout
    user_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(25..55).years.ago
      user.gender = %w[male female].sample
      user.active = true
    end

    # Create address for user profile
    Address.find_or_create_by(addressable: user_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Loanout Individual St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10002'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create business profile for the loanout company
    business_profile = BusinessProfile.find_or_create_by(email: email) do |bp|
      bp.company_name = company_name
      bp.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      bp.primary_contact = user_profile # Required for mandatory_fields?
    end

    # Create address for business profile
    Address.find_or_create_by(addressable: business_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Loanout Blvd"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10001'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    external_member = ExternalCompanyMember.find_or_create_by(company: company, business_profile: business_profile) do |member|
      member.member_type = 'loan_out'
      member.user_profile = user_profile
    end
    external_member.save! if external_member.new_record?

    payee = Payee.find_or_create_by(payable: external_member) do |p|
      p.payee_type = 'loanout'
      p.job_start_date = job_start_date
      p.work_location = company.work_locations.first
    end

    # Backdate payee creation
    payee.save! if payee.new_record?
    payee.update_columns(created_at: job_start_date, updated_at: job_start_date)

    # Create loan-out details
    create_loanout_details(payee)

    # Update onboarded status
    payee.update!(onboarded: true)

    puts "✅ Created loan-out: #{company_name}"
    payee
  end

  def create_non_union_employee(company, first_name, last_name, email)
    # Calculate job start date based on company creation
    company_start = company.created_at || 3.months.ago
    job_start_date = company_start + rand(0..30).days

    # Create user profile
    employee_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(20..50).years.ago
      user.legal_status = 'citizen'
      user.active = true
    end

    # Create address
    Address.find_or_create_by(addressable: employee_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = '789 Non-Union St'
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10004'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create company member with non-union employee role
    employee_role = AccessRole.find_by(role_type: 'employee', category: 'non_union') || AccessRole.find_by(role_type: 'employee')
    company_member = CompanyMember.find_or_create_by(profile: employee_profile, company: company) do |member|
      member.invited_at = company_start
      member.joined_at = company_start + 1.minute
      member.access_role = employee_role
    end
    company_member.save! if company_member.new_record?

    # Create payee
    payee = Payee.find_or_create_by(payable: company_member) do |p|
      p.payee_type = 'employee'
      p.job_start_date = job_start_date
      p.work_location = company.work_locations.first
      p.i9_data = {
        'document_number' => '123456789',
        'document_issuing_authority' => 'DHS',
        'not_expired' => 'true'
      }
    end

    # Backdate payee creation
    payee.save! if payee.new_record?
    payee.update_columns(created_at: job_start_date, updated_at: job_start_date)

    # Create non-union employee details (no union config)
    create_non_union_employee_details(payee)

    # Update onboarded status
    payee.update!(onboarded: true)

    puts "✅ Created non-union employee: #{first_name} #{last_name}"
    payee
  end

  def create_employee_agent(company, first_name, last_name, email)
    # Calculate job start date based on company creation
    company_start = company.created_at || 3.months.ago
    job_start_date = company_start + rand(0..30).days

    # Create user profile
    employee_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(20..50).years.ago
      user.legal_status = 'citizen'
      user.active = true
    end

    # Create address
    Address.find_or_create_by(addressable: employee_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = '456 Agent-Actor Ave'
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10005'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create company member with Principal Actor union role
    principal_actor_role = AccessRole.find_by(name: 'Principal Actor', category: 'union') || AccessRole.find_by(role_type: 'employee')
    company_member = CompanyMember.find_or_create_by(profile: employee_profile, company: company) do |member|
      member.invited_at = company_start
      member.joined_at = company_start + 1.minute
      member.access_role = principal_actor_role
    end
    company_member.save! if company_member.new_record?

    # Create payee
    payee = Payee.find_or_create_by(payable: company_member) do |p|
      p.payee_type = 'employee'
      p.job_start_date = job_start_date
      p.work_location = company.work_locations.first
      p.i9_data = {
        'document_number' => '123456789',
        'document_issuing_authority' => 'DHS',
        'not_expired' => 'true'
      }
    end

    # Backdate payee creation
    payee.save! if payee.new_record?
    payee.update_columns(created_at: job_start_date, updated_at: job_start_date)

    # Create employee details
    create_employee_details(payee)

    # Update onboarded status
    payee.update!(onboarded: true)

    puts "✅ Created employee-agent: #{first_name} #{last_name}"
    payee
  end

  def create_contractor_entity(company, company_name, email)
    company_start = company.created_at || 3.months.ago
    job_start_date = company_start + rand(15..45).days

    # Create user profile for primary contact
    contact_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = 'Anna'
      user.last_name = 'Choreographer'
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(25..55).years.ago
      user.active = true
    end

    business_profile = BusinessProfile.find_or_create_by(email: email) do |bp|
      bp.company_name = company_name
      bp.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      bp.primary_contact = contact_profile # Required for mandatory_fields?
    end
    business_profile.save! if business_profile.new_record?

    # Create address for business profile
    Address.find_or_create_by(addressable: business_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Choreography St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10003'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    external_member = ExternalCompanyMember.find_or_create_by(company: company, business_profile: business_profile) do |member|
      member.member_type = 'contractor'
    end
    external_member.save! if external_member.new_record?

    payee = Payee.find_or_create_by(payable: external_member) do |p|
      p.payee_type = 'contractor'
      p.job_start_date = job_start_date
      p.work_location = company.work_locations.first
    end

    payee.save! if payee.new_record?
    payee.update_columns(created_at: job_start_date, updated_at: job_start_date)

    create_contractor_details(payee)
    payee.update!(onboarded: true)

    puts "✅ Created contractor entity: #{company_name}"
    payee
  end

  def create_vendor_individual(company, first_name, last_name, email)
    vendor_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(25..55).years.ago
      user.active = true
    end

    # Create address for vendor profile
    Address.find_or_create_by(addressable: vendor_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Vendor St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10004'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create company member for individual vendor
    vendor_role = AccessRole.find_by(role_type: 'contractor') || AccessRole.find_by(name: 'Vendor')
    company_member = CompanyMember.find_or_create_by(profile: vendor_profile, company: company) do |member|
      member.invited_at = Time.current
      member.joined_at = 1.minute.from_now
      member.access_role = vendor_role
    end
    company_member.save! if company_member.new_record?

    payee = Payee.find_or_create_by(payable: company_member) do |p|
      p.payee_type = 'vendor'
      p.job_start_date = Time.current.to_date
      p.work_location = company.work_locations.first
    end

    # Create vendor details (tax profile, payment config, documents)
    create_vendor_details(payee)

    payee.update!(onboarded: true)

    puts "✅ Created vendor individual: #{first_name} #{last_name}"
    payee
  end

  def create_vendor_entity(company, company_name, email)
    # Create user profile for primary contact
    contact_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = 'Contact'
      user.last_name = 'Person'
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(25..55).years.ago
      user.active = true
    end

    business_profile = BusinessProfile.find_or_create_by(email: email) do |bp|
      bp.company_name = company_name
      bp.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      bp.primary_contact = contact_profile # Required for mandatory_fields?
    end
    business_profile.save! if business_profile.new_record?

    # Create address for business profile
    Address.find_or_create_by(addressable: business_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Vendor Ave"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10001'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    external_member = ExternalCompanyMember.find_or_create_by(company: company, business_profile: business_profile) do |member|
      member.member_type = 'vendor'
    end
    external_member.save! if external_member.new_record?

    payee = Payee.find_or_create_by(payable: external_member) do |p|
      p.payee_type = 'vendor'
      p.job_start_date = Time.current.to_date
      p.work_location = company.work_locations.first
    end

    # Create vendor details (tax profile, payment config, documents)
    create_vendor_details(payee)

    payee.update!(onboarded: true)

    puts "✅ Created vendor entity: #{company_name}"
    payee
  end

  def create_employee_details(payee, with_agent: false, with_manager: false, with_child_trust: false)
    # Tax profile
    TaxProfile.find_or_create_by(payee_id: payee.id) do |tax|
      tax.tax_classification = 'employee'
      tax.w4_data = {
        'filing_status' => 'single',
        'multiple_jobs' => 'false',
        'dependents_amount' => '0'
      }
      tax.state_data = {
        'res_state_code' => 'NY',
        'state_filing_status' => 'single',
        'total_allowances' => '2'
      }
    end

    # Payment configuration
    PaymentConfig.find_or_create_by(paymentable: payee) do |config|
      config.payment_method = 'direct_deposit'
      config.bank_name = 'Employee Bank'
      config.routing_number = '021000021'
      config.account_type = 'checking'
      config.bank_account_number = rand(100_000_000..999_999_999).to_s
      config.account_holder_name = payee.full_name
    end

    # Internal engagement with union configuration and 401k benefits
    engagement = InternalPayeeEngagement.find_or_create_by(payee: payee) do |eng|
      eng.benefits = {
        '401k' => {
          'optin' => true,
          'percentage' => rand(3.0..5.0).round(1)
        }
      }
    end

    if engagement.persisted?
      # Update benefits if engagement already existed
      unless engagement.benefits&.dig('401k', 'optin')
        engagement.update!(
          benefits: {
            '401k' => {
              'optin' => true,
              'percentage' => rand(3.0..5.0).round(1)
            }
          }
        )
      end
      # Union configuration with Principal Actor job title
      union = Union.find_or_create_by(name: "Actors' Equity Association") do |u|
        u.code = 'AEA'
      end
      principal_actor_role = AccessRole.find_by(name: 'Principal Actor', category: 'union')
      PayeeUnionConfig.find_or_create_by(internal_payee_engagement: engagement) do |config|
        config.union_id = union.id
        config.job_title_id = principal_actor_role&.id || AccessRole.first&.id || 1
        config.is_union_member = true
        config.role = 'Principal Actor'
        config.department = 'AEA-Performance'
      end

      # Pay rates - 1 default + 4 other
      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_performance', cost_code: '4104') do |rate|
        rate.amount = rand(2000..3500)
        rate.classification = 'default'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_rehearsal', cost_code: '4104') do |rate|
        rate.amount = rand(1500..2500)
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_performance', cost_code: '4108') do |rate|
        rate.amount = rand(2200..3700)
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_rehearsal', cost_code: '4108') do |rate|
        rate.amount = rand(1700..2700)
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_performance', cost_code: '4102') do |rate|
        rate.amount = rand(2500..4000)
        rate.classification = 'other'
      end

      # Increments
      PayeeAdjustment.find_or_create_by(internal_payee_engagement: engagement, category: 'Performance Bonus') do |adj|
        adj.adjustment_type = 'increment'
        adj.amount = rand(100..300)
        adj.frequency = 'weekly'
      end

      # Allowances with cost codes
      PayeeAdjustment.find_or_create_by(internal_payee_engagement: engagement, category: 'Travel Allowance') do |adj|
        adj.adjustment_type = 'allowance'
        adj.amount = rand(50..200)
        adj.frequency = 'daily'
        adj.cost_code = '4104'
      end

      PayeeAdjustment.find_or_create_by(internal_payee_engagement: engagement, category: 'Meal Allowance') do |adj|
        adj.adjustment_type = 'allowance'
        adj.amount = rand(25..75)
        adj.frequency = 'daily'
        adj.cost_code = '4102'
      end

      # Create representatives if specified
      create_representatives(engagement, with_agent: with_agent, with_manager: with_manager)

      # Create child trust if specified
      create_child_trust(engagement) if with_child_trust
    end

    # Create onboarding documents
    create_onboarding_documents(payee)

    puts '✅ Created employee details with engagement'
  end

  def create_contractor_details(payee)
    # Tax profile
    TaxProfile.find_or_create_by(payee: payee) do |tax|
      tax.tax_classification = 'contractor'
      tax.w9_data = {
        'name' => "#{payee.full_name} Consulting",
        'federal_tax_classification' => 'individual'
      }
    end

    # Payment configuration
    PaymentConfig.find_or_create_by(paymentable: payee) do |config|
      config.payment_method = 'direct_deposit'
      config.bank_name = 'Contractor Bank'
      config.routing_number = '021000021'
      config.account_type = 'checking'
      config.bank_account_number = rand(100_000_000..999_999_999).to_s
      config.account_holder_name = payee.full_name
    end

    # Create onboarding documents
    create_onboarding_documents(payee)
  end

  def create_onboarding_documents(payee)
    # Get the company owner as uploader
    uploader = payee.payable.company.owned_by

    # Create W-4 document for employee
    if payee.employee?
      unless Document.exists?(documentable: payee, document_category: 'payee_tax_form', document_type: 'w4_form')
        doc = Document.new(documentable: payee, document_category: 'payee_tax_form', document_type: 'w4_form', uploaded_by: uploader)
        doc.file.attach(io: demo_pdf_io, filename: 'w4.pdf', content_type: 'application/pdf')
        doc.save!
      end
      unless Document.exists?(documentable: payee, document_category: 'payee_tax_form', document_type: 'i9_form')
        doc = Document.new(documentable: payee, document_category: 'payee_tax_form', document_type: 'i9_form', uploaded_by: uploader)
        doc.file.attach(io: demo_pdf_io, filename: 'i9.pdf', content_type: 'application/pdf')
        doc.save!
      end

      # Attach validation document
      payee.validation_document.attach(
        io: demo_signature_io,
        filename: 'validation_document.jpg',
        content_type: 'image/jpeg'
      )

      puts '✓ Created employee onboarding documents'
    end

    # Create W-9 document for contractors, loan-outs, and vendors
    return unless payee.contractor? || payee.loanout? || payee.vendor?

    unless Document.exists?(documentable: payee, document_category: 'payee_tax_form', document_type: 'w9_form')
      doc = Document.new(documentable: payee, document_category: 'payee_tax_form', document_type: 'w9_form', uploaded_by: uploader)
      doc.file.attach(io: demo_pdf_io, filename: 'w9.pdf', content_type: 'application/pdf')
      doc.save!
    end
    puts "✓ Created #{payee.payee_type} onboarding documents"
  end

  def create_loanout_details(payee)
    # Tax profile
    TaxProfile.find_or_create_by(payee: payee) do |tax|
      tax.tax_classification = 'loan_out'
      tax.w9_data = {
        'name' => payee.full_name,
        'federal_tax_classification' => 'corporation'
      }
    end

    # Payment configuration
    PaymentConfig.find_or_create_by(paymentable: payee) do |config|
      config.payment_method = 'direct_deposit'
      config.bank_name = 'Business Bank'
      config.routing_number = '021000021'
      config.account_type = 'business_checking'
      config.bank_account_number = rand(100_000_000..999_999_999).to_s
      config.account_holder_name = payee.full_name
    end

    # Internal engagement for loanout (they follow union rules) with 401k benefits
    engagement = InternalPayeeEngagement.find_or_create_by(payee: payee) do |eng|
      eng.benefits = {
        '401k' => {
          'optin' => true,
          'percentage' => rand(3.0..5.0).round(1)
        }
      }
    end

    if engagement.persisted?
      # Update benefits if engagement already existed
      unless engagement.benefits&.dig('401k', 'optin')
        engagement.update!(
          benefits: {
            '401k' => {
              'optin' => true,
              'percentage' => rand(3.0..5.0).round(1)
            }
          }
        )
      end
      # Union configuration
      union = Union.find_or_create_by(name: "Actors' Equity Association") do |u|
        u.code = 'AEA'
      end
      principal_actor_role = AccessRole.find_by(name: 'Principal Actor', category: 'union')
      PayeeUnionConfig.find_or_create_by(internal_payee_engagement: engagement) do |config|
        config.union_id = union.id
        config.job_title_id = principal_actor_role&.id || AccessRole.first&.id || 1
        config.is_union_member = true
        config.role = 'Principal Actor'
        config.department = 'AEA-Performance'
      end

      # Pay rates - 1 default + 4 other
      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_performance', cost_code: '6100') do |rate|
        rate.amount = rand(3000..5000)
        rate.classification = 'default'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_rehearsal', cost_code: '6100') do |rate|
        rate.amount = rand(2000..3500)
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_performance', cost_code: '6200') do |rate|
        rate.amount = rand(3200..5200)
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_rehearsal', cost_code: '6200') do |rate|
        rate.amount = rand(2200..3700)
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', earning_code: 'salary_performance', cost_code: '6300') do |rate|
        rate.amount = rand(3500..5500)
        rate.classification = 'other'
      end
    end

    # Create onboarding documents
    create_onboarding_documents(payee)
  end

  def create_non_union_employee_details(payee)
    # Tax profile
    TaxProfile.find_or_create_by(payee: payee) do |tax|
      tax.tax_classification = 'employee'
      tax.w4_data = {
        'filing_status' => 'single',
        'multiple_jobs' => 'false',
        'dependents_amount' => '0'
      }
      tax.state_data = {
        'res_state_code' => 'NY',
        'state_filing_status' => 'single',
        'total_allowances' => '2'
      }
    end

    # Payment configuration
    PaymentConfig.find_or_create_by(paymentable: payee) do |config|
      config.payment_method = 'direct_deposit'
      config.bank_name = 'Employee Bank'
      config.routing_number = '021000021'
      config.account_type = 'checking'
      config.bank_account_number = rand(100_000_000..999_999_999).to_s
      config.account_holder_name = payee.full_name
    end

    # Internal engagement for non-union employee
    engagement = InternalPayeeEngagement.find_or_create_by(payee: payee)

    if engagement.persisted?
      # Non-union config (required for onboarding)
      employee_role = AccessRole.find_by(role_type: 'employee', category: 'non_union') || AccessRole.find_by(role_type: 'employee')
      PayeeUnionConfig.find_or_create_by(internal_payee_engagement: engagement) do |config|
        config.union_id = nil
        config.job_title_id = employee_role&.id || 1
        config.is_union_member = false
        config.role = 'Non-Union Employee'
        config.department = 'General'
      end

      # Pay rates - 1 default + 4 other with different frequencies
      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'hourly', cost_code: '4108') do |rate|
        rate.amount = rand(15..25)
        rate.earning_code = 'salary_performance'
        rate.classification = 'default'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'weekly', cost_code: '4104') do |rate|
        rate.amount = rand(800..1200)
        rate.earning_code = 'salary_performance'
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'monthly', cost_code: '4108') do |rate|
        rate.amount = rand(3500..5000)
        rate.earning_code = 'salary_performance'
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'daily', cost_code: '4102') do |rate|
        rate.amount = rand(150..250)
        rate.earning_code = 'salary_performance'
        rate.classification = 'other'
      end

      PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'biweekly', cost_code: '4104') do |rate|
        rate.amount = rand(1600..2400)
        rate.earning_code = 'salary_performance'
        rate.classification = 'other'
      end

      # Allowances with cost codes
      PayeeAdjustment.find_or_create_by(internal_payee_engagement: engagement, category: 'Travel Allowance') do |adj|
        adj.adjustment_type = 'allowance'
        adj.amount = rand(50..100)
        adj.frequency = 'daily'
        adj.cost_code = '4104'
      end

      PayeeAdjustment.find_or_create_by(internal_payee_engagement: engagement, category: 'Meal Allowance') do |adj|
        adj.adjustment_type = 'allowance'
        adj.amount = rand(25..50)
        adj.frequency = 'daily'
        adj.cost_code = '4102'
      end
    end

    # Create onboarding documents
    create_onboarding_documents(payee)

    puts '✅ Created non-union employee details with engagement'
  end

  def create_union_company_for_user(owner, company_name, company_code)
    tenant = Tenant.find_by(code: 'ACC-TRACKC-FCd1Zm')
    company_start_date = 3.months.ago

    company = Company.find_or_create_by(code: company_code) do |c|
      c.name = company_name
      c.company_type = 'production'
      c.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      c.phone = "555#{rand(1_000_000..9_999_999)}"
      c.owned_by = owner
      c.tenant = tenant
    end

    IrsTaxFilingSeeder.seed_for_company(company)
    company.update_columns(created_at: company_start_date, updated_at: company_start_date)

    admin_role = AccessRole.find_by(role_type: 'admin') || AccessRole.first
    company_member = CompanyMember.find_or_create_by(profile: owner, company: company) do |member|
      member.invited_at = company_start_date
      member.joined_at = company_start_date + 1.minute
      member.access_role = admin_role
    end
    company_member.update_columns(created_at: company_start_date, updated_at: company_start_date)

    Address.find_or_create_by(addressable: company, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Union Ave"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10001'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    seeded_work_location = WorkLocation.first
    company.update!(work_location_ids: [seeded_work_location.id]) if seeded_work_location

    create_company_configs_with_past_dates(company, company_start_date)
    create_union_configs(company)
    complete_all_onboarding_stages(company, owner)
    approve_company(company, owner, company_start_date)

    puts "✅ Created union company: #{company_name}"
    company
  end

  def create_non_union_company_for_user(owner, company_name, company_code)
    tenant = Tenant.find_by(code: 'ACC-TRACKC-FCd1Zm')
    company_start_date = 3.months.ago

    company = Company.find_or_create_by(code: company_code) do |c|
      c.name = company_name
      c.company_type = 'production'
      c.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      c.phone = "555#{rand(1_000_000..9_999_999)}"
      c.owned_by = owner
      c.tenant = tenant
    end

    IrsTaxFilingSeeder.seed_for_company(company)
    company.update_columns(created_at: company_start_date, updated_at: company_start_date)

    admin_role = AccessRole.find_by(role_type: 'admin') || AccessRole.first
    company_member = CompanyMember.find_or_create_by(profile: owner, company: company) do |member|
      member.invited_at = company_start_date
      member.joined_at = company_start_date + 1.minute
      member.access_role = admin_role
    end
    company_member.update_columns(created_at: company_start_date, updated_at: company_start_date)

    Address.find_or_create_by(addressable: company, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Theater St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10001'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    seeded_work_location = WorkLocation.first
    company.update!(work_location_ids: [seeded_work_location.id]) if seeded_work_location

    create_company_configs_with_past_dates(company, company_start_date)
    create_non_union_configs(company)
    complete_all_onboarding_stages(company, owner)
    approve_company(company, owner, company_start_date)

    puts "✅ Created non-union company: #{company_name}"
    company
  end

  def create_union_company(email, company_name, company_code)
    owner = create_user_with_cognito(
      first_name: 'Union',
      last_name: 'Director',
      email: email
    )

    tenant = Tenant.find_by(code: 'ACC-TRACKC-FCd1Zm')
    company_start_date = 3.months.ago

    company = Company.find_or_create_by(code: company_code) do |c|
      c.name = company_name
      c.company_type = 'production'
      c.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      c.phone = "555#{rand(1_000_000..9_999_999)}"
      c.owned_by = owner
      c.tenant = tenant
    end

    IrsTaxFilingSeeder.seed_for_company(company)
    company.update_columns(created_at: company_start_date, updated_at: company_start_date)

    admin_role = AccessRole.find_by(role_type: 'admin') || AccessRole.first
    company_member = CompanyMember.find_or_create_by(profile: owner, company: company) do |member|
      member.invited_at = company_start_date
      member.joined_at = company_start_date + 1.minute
      member.access_role = admin_role
    end
    company_member.update_columns(created_at: company_start_date, updated_at: company_start_date)

    Address.find_or_create_by(addressable: company, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Union Ave"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10001'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    seeded_work_location = WorkLocation.first
    company.update!(work_location_ids: [seeded_work_location.id]) if seeded_work_location

    create_company_configs_with_past_dates(company, company_start_date)
    create_union_configs(company)
    complete_all_onboarding_stages(company, owner)
    approve_company(company, owner, company_start_date)

    puts "✅ Created union company: #{company_name}"
    company
  end

  def create_non_union_company(email, company_name, company_code)
    owner = create_user_with_cognito(
      first_name: 'Independent',
      last_name: 'Producer',
      email: email
    )

    tenant = Tenant.find_by(code: 'ACC-TRACKC-FCd1Zm')
    company_start_date = 3.months.ago

    company = Company.find_or_create_by(code: company_code) do |c|
      c.name = company_name
      c.company_type = 'production'
      c.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      c.phone = "555#{rand(1_000_000..9_999_999)}"
      c.owned_by = owner
      c.tenant = tenant
    end

    IrsTaxFilingSeeder.seed_for_company(company)
    company.update_columns(created_at: company_start_date, updated_at: company_start_date)

    admin_role = AccessRole.find_by(role_type: 'admin') || AccessRole.first
    company_member = CompanyMember.find_or_create_by(profile: owner, company: company) do |member|
      member.invited_at = company_start_date
      member.joined_at = company_start_date + 1.minute
      member.access_role = admin_role
    end
    company_member.update_columns(created_at: company_start_date, updated_at: company_start_date)

    Address.find_or_create_by(addressable: company, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Independent St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10002'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    seeded_work_location = WorkLocation.first
    company.update!(work_location_ids: [seeded_work_location.id]) if seeded_work_location

    create_company_configs_with_past_dates(company, company_start_date)
    create_non_union_configs(company)
    complete_all_onboarding_stages(company, owner)
    approve_company(company, owner, company_start_date)

    puts "✅ Created non-union company: #{company_name}"
    company
  end

  def create_union_configs(company)
    config = CompanyUnionConfiguration.find_or_create_by(company: company) do |c|
      c.union_type = 'union'
      c.union_name = "Actors' Equity Association"
      c.agreement_type = 'Production'
      c.agreement_type_configuration = {
        'musical_or_dramatic' => 'musical',
        'aea_employer_id' => "EMP#{rand(1000..9999)}",
        'aea_production_title' => company.name,
        'aea_business_representative' => company.owned_by.full_name
      }
      c.active = true
      c.approved = true
    end

    # Manually trigger the stage completion like the controller does
    mark_union_config_stage_completed(company, config)
    puts '✅ Created union configurations with AEA'

    # Cost code configuration
    create_cost_code_config(company)
  end

  def create_company_signature(company)
    # Upload signature to company using the working pattern
    file = demo_signature_io
    document = company.documents.new(
      document_category: 'company_signature',
      document_type: 'primary_signature',
      uploaded_by: company.owned_by
    )
    document.file.attach(
      io: file,
      filename: 'company_signature.jpg',
      content_type: 'image/jpeg'
    )
    document.save!
    puts '✓ Created company signature'
  end

  def create_non_union_configs(company)
    config = CompanyUnionConfiguration.find_or_create_by(company: company) do |c|
      c.union_type = 'non-union'
      c.active = true
      c.approved = true
    end

    # Manually trigger the stage completion like the controller does
    mark_union_config_stage_completed(company, config)
    puts '✅ Created non-union configurations'
  end

  def mark_union_config_stage_completed(company, config)
    stage = company.onboarding_stages.find_or_initialize_by(stage_key: 'union_config')

    return stage if stage.status == 'completed'

    case config.filling_status
    when 'partially_complete'
      stage.status = 'pending'
      stage.completed_at = nil
      stage.started_at = Time.current
      stage.updated_by = company.owned_by
    when 'complete'
      stage.status = 'completed'
      stage.completed_at = Time.current
      stage.updated_by = company.owned_by
    end

    stage.save!
    stage
  end

  def create_representatives(engagement, with_agent: false, with_manager: false)
    # Only employees can have agents/managers - skip for contractors/vendors/loanouts
    return unless engagement.payee.employee?

    if with_agent
      agent_payee = create_representative_payee(engagement.payee.payable.company, 'Agent', 'Smith', 'agent.smith@example.com')
      Representative.find_or_create_by(payee: agent_payee, internal_payee_engagement: engagement) do |rep|
        rep.representative_type = 'agent'
        rep.fee_rehearsal_percentage = rand(5..15)
        rep.fee_performance_percentage = rand(5..15)
        rep.email = 'agent.smith@example.com'
        rep.authorized_to_act = true
      end
    end

    return unless with_manager

    manager_payee = create_representative_payee(engagement.payee.payable.company, 'Manager', 'Johnson', 'manager.johnson@example.com')
    Representative.find_or_create_by(payee: manager_payee, internal_payee_engagement: engagement) do |rep|
      rep.representative_type = 'manager'
      rep.fee_rehearsal_percentage = rand(10..20)
      rep.fee_performance_percentage = rand(10..20)
      rep.email = 'manager.johnson@example.com'
      rep.authorized_to_act = true
    end
  end

  def create_representative_payee(company, first_name, last_name, email)
    # Create user profile for primary contact
    contact_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = first_name
      user.last_name = last_name
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(25..55).years.ago
      user.active = true
    end

    # Create business profile for representative
    business_profile = BusinessProfile.find_or_create_by(email: email) do |bp|
      bp.company_name = "#{first_name} #{last_name} Services"
      bp.fein = "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}"
      bp.primary_contact = contact_profile
    end

    # Create address for business profile
    Address.find_or_create_by(addressable: business_profile, address_type: 'primary') do |addr|
      addr.address_line_1 = "#{rand(100..999)} Business St"
      addr.city = 'New York'
      addr.state = 'NY'
      addr.zip_code = '10001'
      addr.country = 'US'
      addr.active_from = Time.current
    end

    # Create external company member
    external_member = ExternalCompanyMember.find_or_create_by(company: company, business_profile: business_profile) do |member|
      member.member_type = 'representative'
    end

    # Check if payee exists and validate is_rep status
    existing_payee = Payee.find_by(payable: external_member)
    if existing_payee && !existing_payee.is_rep
      raise ArgumentError, "Email already #{existing_payee.payee_type} of the company"
    end

    return existing_payee if existing_payee&.is_rep

    # Create payee
    payee = Payee.find_or_create_by(payable: external_member) do |p|
      p.payee_type = 'vendor'
      p.is_rep = true
      p.job_start_date = Date.current
      p.work_location = company.work_locations.first
    end

    # Create vendor details for representative (tax profile, payment config, documents)
    create_vendor_details(payee)
    payee.update!(onboarded: true)

    payee
  end

  def create_child_trust(engagement)
    # Only employees can have child trust - skip for contractors/vendors/loanouts
    return unless engagement.payee.employee?

    PayeeChildTrustConfig.find_or_create_by(internal_payee_engagement: engagement) do |config|
      config.trust_percentage = rand(15..25)
      config.trust_name = "#{engagement.payee.full_name} Child Trust"
      config.beneficiary_name = "#{engagement.payee.full_name} Child"
      config.effective_date = Date.current
    end
  end

  def create_vendor_details(payee)
    # Tax profile
    TaxProfile.find_or_create_by(payee: payee) do |tax|
      tax.tax_classification = 'contractor'
      tax.w9_data = {
        'name' => payee.full_name,
        'federal_tax_classification' => 'individual'
      }
    end

    # Payment configuration
    PaymentConfig.find_or_create_by(paymentable: payee) do |config|
      config.payment_method = 'direct_deposit'
      config.bank_name = 'Vendor Bank'
      config.routing_number = '021000021'
      config.account_type = 'checking'
      config.bank_account_number = rand(100_000_000..999_999_999).to_s
      config.account_holder_name = payee.full_name
    end

    # Create onboarding documents
    create_onboarding_documents(payee)
  end

  def create_cost_code_config(company)
    # Create company cost code config from boilerplate
    boilerplate = CompanyCostCodeConfig.boilerplate.first
    return unless boilerplate

    CompanyCostCodeConfig.find_or_create_by(company: company, code_type: 'custom') do |config|
      config.data = boilerplate.data.deep_dup
    end

    puts '✅ Created cost code configuration'
  end
end
