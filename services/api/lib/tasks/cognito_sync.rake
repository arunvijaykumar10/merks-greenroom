namespace :cognito do
  desc 'Sync users from Cognito to database'
  task sync_users: :environment do
    puts 'Starting Cognito user sync...'
    credentials =
      if ENV['AWS_ACCESS_KEY_ID'].empty?
        begin
          Rails.logger.info 'Attempting to use ECS credentials'
          Aws::ECSCredentials.new
        rescue StandardError => e
          Rails.logger.warn "Instance profile credentials failed: #{e.message}"
          nil
        end
      else
        Rails.logger.info 'Using provided AWS access key credentials'
        Aws::Credentials.new(ENV['AWS_ACCESS_KEY_ID'], ENV.fetch('AWS_SECRET_ACCESS_KEY', nil))
      end

    client = Aws::CognitoIdentityProvider::Client.new(
      region: ENV.fetch('AWS_REGION', 'us-east-2'),
      credentials:
    )

    user_pool_id = ENV.fetch('COGNITO_USER_POOL_ID')
    users = []
    next_token = nil

    # Fetch all users from Cognito
    loop do
      response = client.list_users(
        user_pool_id: user_pool_id,
        pagination_token: next_token
      )

      users.concat(response.users)
      next_token = response.pagination_token
      break unless next_token
    end

    puts "Found #{users.count} users in Cognito"

    users.each do |cognito_user|
      email = cognito_user.attributes.find { |attr| attr.name == 'email' }&.value
      next unless email

      # Skip if user already exists
      if UserProfile.exists?(email: email)
        puts "Skipping existing user: #{email}"
        next
      end

      # Extract custom attributes
      company_role = cognito_user.attributes.find { |attr| attr.name == 'custom:role_id' }&.value
      company_name = cognito_user.attributes.find { |attr| attr.name == 'custom:entity_name' }&.value
      company_type = cognito_user.attributes.find { |attr| attr.name == 'custom:entity_type' }&.value

      next unless company_name && company_role

      ActiveRecord::Base.transaction do
        # Find or create user profile first
        user_profile = UserProfile.find_or_create_by(email: email) do |u|
          u.first_name = cognito_user.attributes.find { |attr| attr.name == 'given_name' }&.value || 'Unknown'
          u.last_name = cognito_user.attributes.find { |attr| attr.name == 'family_name' }&.value || 'User'
          u.active = true
        end

        # Find or create company
        company = Company.find_or_create_by(name: company_name) do |c|
          c.code = company_name.parameterize.upcase
          c.company_type = company_type
          c.tenant = Tenant.first || Tenant.create!(name: 'Default')
          c.owned_by = user_profile
        end

        # Assign seeded work location to the company if it's newly created
        if company.work_location_ids.blank?
          seeded_work_location = WorkLocation.first
          company.update!(work_location_ids: [seeded_work_location.id]) if seeded_work_location
        end

        # Find access role by ID
        access_role = AccessRole.find(company_role)

        # Create company member if not exists
        company_member = CompanyMember.find_or_create_by(
          profile: user_profile,
          company: company
        ) do |cm|
          cm.access_role = access_role
          cm.invited_at = 1.minute.ago
          cm.joined_at = Time.current
        end

        company_member.save! if company_member.changed?

        puts "Synced user: #{email} -> #{company_name} (#{company_role})"
      end
    rescue StandardError => e
      puts "Error syncing user #{email}: #{e.message}"
    end

    puts 'Cognito user sync completed'
  end

  desc 'Delete users from Cognito except specified emails'
  task :delete_users, [:except_emails] => :environment do |_t, args|
    except_emails = (args[:except_emails] || ENV['EXCEPT_EMAILS'] || '').split(',').map(&:strip).reject(&:empty?)

    puts "Deleting Cognito users except: #{except_emails.join(', ')}"

    credentials = if ENV['AWS_ACCESS_KEY_ID'].empty?
                    Aws::ECSCredentials.new
                  else
                    Aws::Credentials.new(ENV['AWS_ACCESS_KEY_ID'], ENV.fetch('AWS_SECRET_ACCESS_KEY', nil))
                  end

    client = Aws::CognitoIdentityProvider::Client.new(
      region: ENV.fetch('AWS_REGION', 'us-east-2'),
      credentials: credentials
    )

    user_pool_id = ENV.fetch('COGNITO_USER_POOL_ID')
    users = []
    next_token = nil
    loop do
      response = client.list_users(
        user_pool_id: user_pool_id,
        pagination_token: next_token
      )
      users.concat(response.users)
      next_token = response.pagination_token
      break unless next_token
    end

    deleted_count = 0
    users.each do |user|
      email = user.attributes.find { |attr| attr.name == 'email' }&.value
      next unless email
      next if except_emails.include?(email)

      begin
        client.admin_delete_user(
          user_pool_id: user_pool_id,
          username: email
        )
        puts "Deleted user: #{email}"
        deleted_count += 1
      rescue StandardError => e
        puts "Error deleting #{email}: #{e.message}"
      end
    end

    puts "Deleted #{deleted_count} users from Cognito"
  end
end
