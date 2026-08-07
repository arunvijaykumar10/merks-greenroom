# db/seeds/mock_data_seeder.rb

require 'base64'

class MockDataSeeder
  def self.seed_from_json(file_path = nil)
    file_path ||= Rails.root.join('db/seeds/complete_mock_data.json')

    unless File.exist?(file_path)
      Rails.logger.debug { "Mock data file not found: #{file_path}" }
      return
    end

    data = JSON.parse(File.read(file_path))
    new(data).seed_all
  end

  def initialize(data)
    @data = data
    @created_users = {}
    @created_tenants = {}
    @created_companies = {}
  end

  def seed_all
    Rails.logger.debug 'Starting mock data seeding...'

    find_tenant
    seed_super_admin
    seed_companies

    Rails.logger.debug 'Mock data seeding completed!'
    print_summary
  end

  private

  def find_tenant
    Rails.logger.debug "\n Finding tenant..."

    # Find existing Trackc tenant
    tenant = Tenant.find_by(name: 'Trackc')
    unless tenant
      Rails.logger.debug '   Trackc tenant not found. Please ensure Trackc tenant exists.'
      return
    end

    Rails.logger.debug { "  Found existing tenant: #{tenant.name}" }
    @trackc_tenant = tenant
  end

  def seed_super_admin
    return unless @data['super_admin']

    Rails.logger.debug "\n Creating super admin..."

    admin_data = @data['super_admin']
    admin = UserProfile.find_or_initialize_by(email: admin_data['email'])

    if admin.new_record?
      admin.assign_attributes(
        first_name: admin_data['first_name'],
        last_name: admin_data['last_name'],
        phone_no: admin_data['phone_no'],
        super_admin: admin_data['super_admin'],
        active: admin_data['active']
      )
      admin.save!
      Rails.logger.debug { "  Created super admin: #{admin.full_name}" }
    else
      Rails.logger.debug { " Found existing super admin: #{admin.full_name}" }
    end

    @created_users[admin_data['email']] = admin
    @super_admin = admin
  end

  def seed_companies
    return unless @data['companies']

    Rails.logger.debug "\n Creating companies..."

    @data['companies'].each do |company_data|
      seed_single_company(company_data)
    end
  end

  def seed_single_company(company_data)
    owner_data = company_data['owner_profile']['user_profile']

    # Create or find owner user profile
    owner = UserProfile.find_or_initialize_by(email: owner_data['email'])
    if owner.new_record?
      owner.assign_attributes(
        first_name: owner_data['first_name'],
        last_name: owner_data['last_name'],
        phone_no: owner_data['phone_no'],
        super_admin: owner_data['super_admin'] || false,
        active: owner_data['active'] != false
      )
      owner.save!
      Rails.logger.debug { " Created owner: #{owner.full_name}" }
    else
      Rails.logger.debug { " Found existing owner: #{owner.full_name}" }
    end

    @created_users[owner_data['email']] = owner

    # Create company
    company = Company.find_or_initialize_by(code: company_data['code'])
    if company.new_record?
      company.assign_attributes(
        name: company_data['name'],
        tenant: @trackc_tenant,
        owned_by: owner,
        company_type: company_data['company_type'],
        fein: company_data['fein'],
        nys_no: company_data['nys_no'],
        phone: company_data['phone'],
        signature_type: company_data['signature_type'] || 'single'
      )
      company.save!
      Rails.logger.debug { "  ✓ Created company: #{company.name}" }
    else
      Rails.logger.debug { "  ↻ Found existing company: #{company.name}" }
    end

    # Create owner as company member
    owner_role = AccessRole.find_by(name: company_data['owner_profile']['role'])
    create_company_member(owner, company, owner_role) if owner_role

    # No other admin users to create

    setup_company_status(company, company_data)
    @created_companies[company_data['code']] = company
  end

  def create_admin_user(admin_data, company)
    user_data = admin_data['user_profile']
    user = UserProfile.find_or_initialize_by(email: user_data['email'])

    if user.new_record?
      user.assign_attributes(
        first_name: user_data['first_name'],
        last_name: user_data['last_name'],
        phone_no: user_data['phone_no'],
        super_admin: user_data['super_admin'] || false,
        active: user_data['active'] != false
      )
      user.save!
      Rails.logger.debug { " Created admin user: #{user.full_name}" }
    else
      Rails.logger.debug { " Found existing admin user: #{user.full_name}" }
    end

    @created_users[user_data['email']] = user

    # Create as company member
    role = AccessRole.find_by(name: admin_data['role'])
    return unless role

    create_company_member(user, company, role)
  end

  def create_company_member(user, company, access_role)
    company_member = CompanyMember.find_or_initialize_by(
      profile: user,
      company: company
    )

    if company_member.new_record?
      company_member.assign_attributes(
        access_role: access_role,
        invited_at: 1.day.ago,
        joined_at: Time.current
      )
      company_member.save!
      Rails.logger.debug { " Added #{user.full_name} to #{company.name} as #{access_role.name}" }
    elsif company_member.access_role != access_role
      company_member.update!(access_role: access_role)
      Rails.logger.debug { "  Updated #{user.full_name}'s role in #{company.name} to #{access_role.name}" }
    else
      Rails.logger.debug { "  #{user.full_name} already member of #{company.name} as #{access_role.name}" }
    end
  end

  def setup_company_status(company, company_data)
    completion_status = company_data['completion_status'] || 'partial'
    review_status = company_data['review_status'] || 'not_submitted'

    Rails.logger.debug { "  Setting up company status: #{completion_status}/#{review_status}" }

    case completion_status
    when 'complete'
      setup_complete_company(company, company_data)
    when 'partial'
      setup_partial_company(company, company_data)
    end

    case review_status
    when 'approved'
      setup_approved_company(company, company_data)
    when 'pending'
      setup_pending_company(company)
    when 'rejected'
      setup_rejected_company(company, company_data)
    when 'not_submitted'
      company.company_review&.destroy
      Rails.logger.debug '  No review record created - company not submitted'
    end
  end

  def setup_complete_company(company, company_data)
    # Create bank config from JSON
    if company_data['bank_config'] && !company.bank_config
      bank_data = company_data['bank_config']
      company.create_bank_config!(
        bank_name: bank_data['bank_name'],
        routing_number_ach: bank_data['routing_number_ach'],
        routing_number_wire: bank_data['routing_number_wire'],
        account_number: bank_data['account_number'],
        account_type: bank_data['account_type'],
        active: bank_data['active'],
        authorized: bank_data['authorized'],
        approved: bank_data['approved']
      )
      Rails.logger.debug '  ✓ Created bank config'
    end

    # Create payroll config from JSON
    if company_data['payroll_config'] && !company.payroll_config
      payroll_data = company_data['payroll_config']
      company.create_payroll_config!(
        frequency: payroll_data['frequency'],
        period: payroll_data['period'],
        start_date: Date.parse(payroll_data['start_date']),
        check_start_number: payroll_data['check_start_number'],
        active: payroll_data['active'],
        approved: payroll_data['approved']
      )
    end

    # Create union config from JSON
    if company_data['union_config'] && !company.company_union_configuration
      union_data = company_data['union_config']
      company.create_company_union_configuration!(
        union_type: union_data['union_type'],
        union_name: union_data['union_name'],
        agreement_type: union_data['agreement_type'],
        active: union_data['active'],
        approved: union_data['approved']
      )
    end

    # Create addresses from JSON
    if company_data['addresses'] && company.addresses.empty?
      company_data['addresses'].each do |address_data|
        company.addresses.create!(
          address_type: address_data['address_type'],
          address_line_1: address_data['address_line_1'],
          address_line_2: address_data['address_line_2'],
          city: address_data['city'],
          state: address_data['state'],
          zip_code: address_data['zip_code'],
          country: address_data['country'],
          active_from: Time.zone.parse(address_data['active_from'])
        )
      end
    end

    # Attach signatures using Active Storage
    return unless company_data['signatures'] && Rails.root.join('mock_data/mock_signature.png').exist?

    signature_file_path = Rails.root.join('mock_data/mock_signature.png')

    if company_data['signatures']['primary_signature']
      company.signature.attach(
        io: File.open(signature_file_path),
        filename: 'mock_signature.png',
        content_type: 'image/png'
      )
    end

    return unless company_data['signatures']['secondary_signature']

    company.secondary_signature.attach(
      io: File.open(signature_file_path),
      filename: 'mock_signature.png',
      content_type: 'image/png'
    )
  end

  def setup_default_complete_company(company)
    # Fallback to default setup
    unless company.bank_config
      company.create_bank_config!(
        bank_name: 'Mock Bank',
        routing_number_ach: '123456789',
        routing_number_wire: '123456789',
        account_number: '987654321',
        account_type: 'checking',
        active: true,
        authorized: true,
        approved: true
      )
    end

    unless company.payroll_config
      company.create_payroll_config!(
        frequency: 'weekly',
        period: 'friday',
        start_date: Date.current,
        check_start_number: 1001,
        active: true,
        approved: true
      )
    end

    unless company.company_union_configuration
      company.create_company_union_configuration!(
        union_type: 'union',
        union_name: 'Mock Union',
        agreement_type: '29_hour_reading',
        active: true,
        approved: true
      )
    end

    return if company.primary_address

    company.addresses.create!(
      address_type: 'primary',
      address_line_1: '123 Theater St',
      city: 'New York',
      state: 'NY',
      zip_code: '10001',
      country: 'US',
      active_from: Time.current
    )
  end

  def setup_partial_company(company, company_data)
    if company_data['payroll_config'] && !company.payroll_config
      payroll_data = company_data['payroll_config']
      company.create_payroll_config!(
        frequency: payroll_data['frequency'],
        period: payroll_data['period'],
        start_date: Date.parse(payroll_data['start_date']),
        check_start_number: payroll_data['check_start_number'],
        active: payroll_data['active'],
        approved: payroll_data['approved']
      )
      Rails.logger.debug 'Created payroll config'
    end

    return unless company_data['addresses'] && company.addresses.empty?

    company_data['addresses'].each do |address_data|
      company.addresses.create!(
        address_type: address_data['address_type'],
        address_line_1: address_data['address_line_1'],
        address_line_2: address_data['address_line_2'],
        city: address_data['city'],
        state: address_data['state'],
        zip_code: address_data['zip_code'],
        country: address_data['country'],
        active_from: Time.zone.parse(address_data['active_from'])
      )
    end
    Rails.logger.debug 'Created addresses'
  end

  def setup_approved_company(company, company_data)
    return unless @super_admin

    review = company.company_review || company.create_company_review!
    review.update!(
      status: 'approved',
      submitted_at: 1.week.ago,
      reviewed_at: 3.days.ago,
      reviewed_by: @super_admin,
      review_notes: company_data['review_notes'] || 'Approved - all requirements met'
    )
    Rails.logger.debug ' Set review status: approved'
  end

  def setup_pending_company(company)
    review = company.company_review || company.create_company_review!
    review.update!(
      status: 'pending',
      submitted_at: 2.days.ago,
      reviewed_by: nil,
      reviewed_at: nil,
      review_notes: nil
    )
  end

  def setup_rejected_company(company, company_data)
    return unless @super_admin

    review = company.company_review || company.create_company_review!
    review.update!(
      status: 'rejected',
      submitted_at: 1.week.ago,
      reviewed_at: 5.days.ago,
      reviewed_by: @super_admin,
      review_notes: company_data['review_notes'] || 'Rejected - missing required documentation'
    )
    Rails.logger.debug ' Set review status: rejected'
  end

  def print_summary
    Rails.logger.debug "\n Summary:"
    Rails.logger.debug '  Tenant: Trackc (existing)'
    Rails.logger.debug { "  Company: #{@created_companies.count}" }
    Rails.logger.debug { "  Users: #{@created_users.count}" }
    Rails.logger.debug { "  Company Members: #{CompanyMember.where(company: @created_companies.values).count}" }
  end
end
