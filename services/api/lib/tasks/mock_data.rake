# lib/tasks/mock_data.rake

namespace :mock do
  desc 'Seed mock data from JSON file'
  task seed: :environment do
    file_path = ENV['MOCK_FILE'] || Rails.root.join('mock_data/complete_mock_data.json')

    puts 'Greenroom Mock Data Seeder'
    puts "Using file: #{file_path}"
    puts '=' * 50

    require_relative '../../mock_data/mock_data_seeder'
    MockDataSeeder.seed_from_json(file_path)
  end

  desc 'Reset and seed mock data'
  task reset: :environment do
    puts 'Resetting mock data...'

    mock_emails = [
      'sarah.johnson@mock-theater.com',
      'mike.wilson@mock-theater.com',
      'david.clark@mock-theater.com',
      'rachel.green@mock-theater.com',
      'super.admin@trackc.com'
    ]

    mock_users = UserProfile.where(email: mock_emails)
    trackc_tenant = Tenant.find_by(name: 'Trackc')
    mock_companies = Company.where(tenant: trackc_tenant, code: %w[CTC-001 PTC-001 RTC-001 ATC-001])

    # Remove in correct order to handle foreign key constraints
    puts 'Removing company access logs...'
    CompanyAccessLog.where(company: mock_companies).destroy_all if defined?(CompanyAccessLog)

    puts 'Removing company members...'
    CompanyMember.where(company: mock_companies).destroy_all

    puts 'Removing companies...'
    mock_companies.destroy_all

    puts 'Removing users...'
    mock_users.destroy_all

    puts 'Skipping tenant removal (using existing Trackc tenant)'

    puts 'Mock data reset complete'

    # Re-seed
    Rake::Task['mock:seed'].invoke
  end

  desc 'Seed complete mock data with full company details'
  task seed_complete: :environment do
    file_path = Rails.root.join('mock_data/complete_mock_data.json')

    puts 'Greenroom Complete Mock Data Seeder'
    puts "Using file: #{file_path}"
    puts '=' * 50

    require_relative '../../mock_data/mock_data_seeder'
    MockDataSeeder.seed_from_json(file_path)

    puts 'Mock User Credentials:'
    puts 'All users password: MockPass123!'
    puts 'Ready for UI testing at localhost!'
  end

  desc 'Create mock users in Cognito from JSON'
  task create_cognito_users: :environment do
    require 'aws-sdk-cognitoidentityprovider'

    file_path = Rails.root.join('mock_data/complete_mock_data.json')
    data = JSON.parse(File.read(file_path))

    client = Aws::CognitoIdentityProvider::Client.new(
      region: ENV.fetch('AWS_REGION', nil),
      access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', nil),
      secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', nil)
    )

    puts 'Creating Cognito users from mock data...'
    puts '=' * 50

    all_users = []

    data['companies']&.each do |company|
      all_users << company['owner_profile']['user_profile']
    end

    unique_users = all_users.uniq { |user| user['email'] }

    unique_users.each do |user_data|
      email = user_data['email']
      password = user_data['password']

      begin
        client.admin_create_user({
                                   user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil),
                                   username: email,
                                   temporary_password: password,
                                   user_attributes: [
                                     { name: 'email', value: email },
                                     { name: 'email_verified', value: 'true' },
                                     { name: 'given_name', value: user_data['first_name'] },
                                     { name: 'family_name', value: user_data['last_name'] }
                                   ],
                                   message_action: 'SUPPRESS'
                                 })

        client.admin_set_user_password({
                                         user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil),
                                         username: email,
                                         password: password,
                                         permanent: true
                                       })

        puts "Created: #{user_data['first_name']} #{user_data['last_name']} (#{email})"
      rescue Aws::CognitoIdentityProvider::Errors::UsernameExistsException
        puts "↻ User already exists: #{email}"
      rescue Aws::CognitoIdentityProvider::Errors::ServiceError => e
        puts "Failed for #{email}: #{e.message}"
      end
    end

    puts 'Cognito users created! Ready for UI authentication.'
  end

  desc 'Delete all mock users from Cognito'
  task delete_cognito_users: :environment do
    require 'aws-sdk-cognitoidentityprovider'

    file_path = Rails.root.join('mock_data/complete_mock_data.json')
    data = JSON.parse(File.read(file_path))

    client = Aws::CognitoIdentityProvider::Client.new(
      region: ENV.fetch('AWS_REGION', nil),
      access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', nil),
      secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', nil)
    )

    puts 'Deleting mock users from Cognito...'
    puts '=' * 50

    # Collect all user emails
    all_emails = []
    all_emails << data['super_admin']['email'] if data['super_admin']

    data['companies']&.each do |company|
      all_emails << company['owner_profile']['user_profile']['email']
    end

    all_emails.each do |email|
      resp = client.list_users({
                                 user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil),
                                 filter: "email = \"#{email}\""
                               })

      resp.users.each do |user|
        client.admin_delete_user({
                                   user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil),
                                   username: user.username
                                 })
        puts "Deleted: #{email}"
      end
    rescue Aws::CognitoIdentityProvider::Errors::ServiceError => e
      puts " Failed to delete #{email}: #{e.message}"
    end

    puts 'Mock users deleted from Cognito.'
  end

  desc 'Complete setup: seed database and create Cognito users'
  task setup_complete: :environment do
    puts 'Complete Mock Data Setup'
    puts '=' * 60

    # Step 1: Seed database
    puts 'Step 1: Seeding database...'
    Rake::Task['mock:seed_complete'].invoke

    # Step 2: Create company access logs
    puts "\nStep 2: Creating company access logs..."
    Rake::Task['mock:create_access_logs'].invoke

    # Step 3: Create Cognito users
    puts "\nStep 3: Creating Cognito users..."
    Rake::Task['mock:create_cognito_users'].invoke

    puts 'Complete setup finished!'
  end

  desc 'Complete cleanup: reset database and delete Cognito users'
  task cleanup_complete: :environment do
    puts 'Complete Mock Data Cleanup'
    puts '=' * 60

    # Step 1: Delete Cognito users
    puts 'Step 1: Deleting Cognito users...'
    Rake::Task['mock:delete_cognito_users'].invoke

    # Step 2: Reset database
    puts "\nStep 2: Resetting database..."
    Rake::Task['mock:reset'].invoke

    puts "\nComplete cleanup finished!"
    puts 'All mock data removed from database and Cognito.'
  end

  desc 'Debug Cognito configuration'
  task debug_cognito: :environment do
    puts 'Cognito Configuration Debug'
    puts '=' * 50

    puts 'Environment Variables:'
    puts "AWS_REGION: #{ENV.fetch('AWS_REGION', nil)}"
    puts "COGNITO_USER_POOL_ID: #{ENV.fetch('COGNITO_USER_POOL_ID', nil)}"
    puts "AWS_ACCESS_KEY_ID: #{ENV['AWS_ACCESS_KEY_ID'] ? 'Set' : 'Not Set'}"
    puts "AWS_SECRET_ACCESS_KEY: #{ENV['AWS_SECRET_ACCESS_KEY'] ? 'Set' : 'Not Set'}"

    if ENV['COGNITO_USER_POOL_ID']
      region_from_pool = ENV['COGNITO_USER_POOL_ID'].split('_')[0]
      puts "\nDetected region from User Pool ID: #{region_from_pool}"

      if ENV['AWS_REGION'] != region_from_pool
        puts "WARNING: AWS_REGION (#{ENV['AWS_REGION']}) doesn't match User Pool region (#{region_from_pool})"
        puts "Set AWS_REGION=#{region_from_pool} in your .env file"
      end
    end

    # Test connection
    if ENV.fetch('AWS_REGION',
                 nil) && ENV.fetch('COGNITO_USER_POOL_ID',
                                   nil) && ENV.fetch('AWS_ACCESS_KEY_ID', nil) && ENV['AWS_SECRET_ACCESS_KEY']
      begin
        require 'aws-sdk-cognitoidentityprovider'

        client = Aws::CognitoIdentityProvider::Client.new(
          region: ENV.fetch('AWS_REGION', nil),
          access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', nil),
          secret_access_key: ENV['AWS_SECRET_ACCESS_KEY']
        )

        resp = client.describe_user_pool({
                                           user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil)
                                         })

        puts "\n Connection successful!"
        puts "User Pool Name: #{resp.user_pool.name}"
        puts "User Pool Region: #{resp.user_pool.arn.split(':')[3]}"
      rescue StandardError => e
        puts "\n Connection failed: #{e.message}"
      end
    else
      puts "\n Missing required environment variables"
    end
  end

  desc 'Delete individual user from Cognito'
  task delete_cognito_user: :environment do
    require 'aws-sdk-cognitoidentityprovider'

    email = ENV.fetch('EMAIL', nil)
    unless email
      puts 'Usage: rails mock:delete_cognito_user EMAIL=user@example.com'
      exit
    end

    client = Aws::CognitoIdentityProvider::Client.new(
      region: ENV.fetch('AWS_REGION', nil),
      access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', nil),
      secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', nil)
    )

    puts "🗑️ Deleting user from Cognito: #{email}"

    begin
      resp = client.list_users({
                                 user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil),
                                 filter: "email = \"#{email}\""
                               })

      if resp.users.empty?
        puts " No user found with email: #{email}"
      else
        resp.users.each do |user|
          client.admin_delete_user({
                                     user_pool_id: ENV.fetch('COGNITO_USER_POOL_ID', nil),
                                     username: user.username
                                   })
          puts "Deleted: #{user.username} (#{email})"
        end
      end
    rescue Aws::CognitoIdentityProvider::Errors::ServiceError => e
      puts "Failed to delete #{email}: #{e.message}"
    end
  end

  desc 'Create company access logs to prevent 302 redirects'
  task create_access_logs: :environment do
    puts 'Creating company access logs...'

    mock_emails = [
      'sarah.johnson@mock-theater.com',
      'mike.wilson@mock-theater.com',
      'david.clark@mock-theater.com',
      'rachel.green@mock-theater.com'
    ]

    UserProfile.where(email: mock_emails).find_each do |user|
      companies = user.companies.active
      next if companies.empty?

      # Create access log for first company (most recent)
      first_company = companies.first

      # Check if access log already exists
      existing_log = CompanyAccessLog.find_by(user_profile: user, company: first_company)

      if existing_log
        puts "  ↻ #{user.full_name} already has access log for #{first_company.name}"
      else
        CompanyAccessLog.create!(
          user_profile: user,
          company: first_company,
          action_type: 'login'
        )
        puts "  ✓ Created access log: #{user.full_name} → #{first_company.name}"
      end
    end

    puts "\nCompany access logs created - /me should now return 200"
  end

  def check_company_completion(company)
    total = 5
    completed = 0

    completed += 1 if company.bank_config&.complete?
    completed += 1 if company.payroll_config.present?
    completed += 1 if company.company_union_configuration.present?
    completed += 1 if company.primary_address.present?
    completed += 1 if company.signature.present?

    status = case completed
             when 0..2 then 'Incomplete'
             when 3..4 then 'Partial'
             when 5 then 'Complete'
             end

    { status: status, completed: completed, total: total }
  end
end
