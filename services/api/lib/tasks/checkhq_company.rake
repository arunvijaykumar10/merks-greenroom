require 'open-uri'

def demo_signature_io
  StringIO.new('dummy signature data')
end

def demo_pdf_io
  StringIO.new("%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n174\n%%EOF")
end

namespace :checkhq do
  desc 'Create company from CheckHQ data'
  task :create_company, [:company_id] => :environment do |_task, args|
    company_id = args[:company_id]
    puts "Fetching company data from CheckHQ for ID: #{company_id}"

    data = fetch_checkhq_data(company_id)
    if data[:success]
      create_company_from_data(data)
    else
      print_fetch_errors(data)
    end
  end

  desc 'Create multiple companies from CheckHQ data'
  task create_bulk_companies: :environment do |_task, _args|
    cognito_emails = list_cognito_users
    grouped_companies = filter_companies_by_cognito_emails(cognito_emails)
    company_ids = grouped_companies.values.flatten.pluck('id')

    if company_ids.empty?
      puts "Usage: rake checkhq:create_bulk_companies['com_id1,com_id2,com_id3']"
      exit
    end

    puts "Creating #{company_ids.length} companies from CheckHQ..."

    company_ids.each_with_index do |company_id, index|
      puts "\n--- Processing company #{index + 1}/#{company_ids.length}: #{company_id.strip} ---"

      begin
        data = fetch_checkhq_data(company_id.strip)
        if data[:success]
          create_company_from_data(data)
          puts "✅ Successfully created company #{company_id.strip}"
        else
          print_fetch_errors(data)
          puts "❌ Failed to create company #{company_id.strip}"
        end
      rescue StandardError => e
        puts "❌ Error creating company #{company_id.strip}: #{e.message}"
      end
    end

    puts "\n🎉 Bulk company creation completed!"
  end

  def fetch_checkhq_data(company_id)
    services = initialize_services
    responses = fetch_all_responses(services, company_id)

    if all_responses_successful?(responses)
      extract_data_from_responses(responses, company_id)
    else
      { success: false, responses: responses }
    end
  end

  def initialize_services
    {
      company: CheckHqCompanyService.new,
      signatory: CheckHqSignatoryService.new,
      workplace: CheckHqWorkplaceService.new,
      bank_account: CheckHqBankAccountService.new,
      employee: CheckHqEmployeeService.new
    }
  end

  def fetch_all_responses(services, company_id)
    {
      company: services[:company].get_company(company_id),
      signatory: services[:signatory].get_signatories(company_id),
      workplace: services[:workplace].get_workplaces(company_id),
      bank_account: services[:bank_account].get_bank_accounts(company_id),
      tax_params: services[:company].get_company_tax_params(company_id),
      employee: services[:employee].get_employees(company_id)
    }
  end

  def all_responses_successful?(responses)
    responses.values.all? { |response| response[:success] }
  end

  def extract_data_from_responses(responses, _company_id)
    company_data = responses[:company][:data]
    signatory_data = responses[:signatory][:data]['results'].first
    workplace_data = responses[:workplace][:data]['results']
    bank_account_data = responses[:bank_account][:data]
    tax_params_data = responses[:tax_params][:data]['results']
    employee_data = responses[:employee][:data]

    print_fetch_success(company_data, signatory_data, workplace_data, bank_account_data, tax_params_data, employee_data)

    {
      success: true,
      company_data: company_data,
      signatory_data: signatory_data,
      workplace_data: workplace_data,
      bank_account_data: bank_account_data,
      tax_params_data: tax_params_data,
      employee_data: employee_data
    }
  end

  def print_fetch_success(company_data, signatory_data, workplace_data, _bank_account_data, tax_params_data, employee_data)
    puts "Successfully fetched company data: #{company_data['legal_name']}"
    puts "Successfully fetched signatory: #{signatory_data['first_name']} #{signatory_data['last_name']}"
    puts "Successfully fetched #{workplace_data.length} workplaces"
    puts 'Successfully fetched bank account'
    puts "Successfully fetched #{tax_params_data.length} tax parameters"
    puts "Successfully fetched #{employee_data.length} employees"
  end

  def print_fetch_errors(data)
    puts 'Failed to fetch data:'
    responses = data[:responses]
    puts "Company: #{responses[:company][:error]}" unless responses[:company][:success]
    puts "Signatory: #{responses[:signatory][:error]}" unless responses[:signatory][:success]
    puts "Workplace: #{responses[:workplace][:error]}" unless responses[:workplace][:success]
    puts "Bank Account: #{responses[:bank_account][:error]}" unless responses[:bank_account][:success]
    puts "Tax Parameters: #{responses[:tax_params][:error]}" unless responses[:tax_params][:success]
    puts "Employee: #{responses[:employee][:error]}" unless responses[:employee][:success]
  end

  def create_company_from_data(data)
    ActiveRecord::Base.transaction do
      @owner = create_owner_profile(data[:signatory_data])
      @tenant = Tenant.find_by(code: 'ACC-TRACKC-FCd1Zm')
      company_start_date = Date.parse(data[:company_data]['start_date'])

      company = create_company_record(data[:company_data], company_start_date)
      create_company_address(company, data[:company_data], company_start_date)
      create_owner_membership(company, company_start_date)

      work_location = setup_work_locations(company, data[:workplace_data], company_start_date)
      create_bank_config(company, data[:bank_account_data], company_start_date, data[:company_data]['default_bank_account'])
      create_payroll_config(company, data[:company_data], company_start_date)

      create_company_signature(company)
      create_tax_parameters(company, data[:tax_params_data], company_start_date)
      create_union_configs(company)
      IrsTaxFilingSeeder.seed_for_company(company)

      create_employees(company, data[:employee_data], work_location)
      create_contractors(company, data[:company_data]['id'], work_location)
      finalize_company_setup(company, data, company_start_date)
    end
  end

  def create_owner_profile(signatory_data)
    UserProfile.find_or_create_by(email: signatory_data['email']) do |profile|
      profile.first_name = signatory_data['first_name']
      profile.last_name = signatory_data['last_name']
      profile.active = true
    end
  end

  def create_company_record(company_data, company_start_date)
    company = Company.create!(
      name: company_data['legal_name'],
      code: company_data['legal_name'].parameterize.upcase,
      company_type: map_checkhq_business_type(company_data['business_type']),
      phone: company_data['phone'],
      signature_type: 'single',
      ext_api_id: company_data['id'],
      tenant: @tenant,
      owned_by: @owner
    )
    company.update_columns(created_at: company_start_date, updated_at: company_start_date)
    company
  end

  def create_company_address(company, company_data, company_start_date)
    return unless company_data['address']

    company.addresses.create!(
      address_type: 'primary',
      active_from: company_start_date,
      address_line_1: company_data['address']['line1'],
      address_line_2: company_data['address']['line2'],
      city: company_data['address']['city'],
      state: company_data['address']['state'],
      zip_code: company_data['address']['postal_code'],
      country: company_data['address']['country'] || 'US'
    )
  end

  def create_owner_membership(company, company_start_date)
    admin_role = AccessRole.find_by(role_type: 'admin') || AccessRole.first
    company_member = CompanyMember.find_or_create_by(profile: @owner, company: company) do |member|
      member.invited_at = company_start_date
      member.joined_at = company_start_date + 1.minute
      member.access_role = admin_role
    end
    company_member.save! if company_member.new_record?
    company_member.update_columns(created_at: company_start_date, updated_at: company_start_date)
  end

  def setup_work_locations(company, workplace_data, company_start_date)
    work_location = WorkLocation.find_by(name: 'New York Main Office')

    workplace_data.each do |workplace|
      company_work_place = CompanyWorkLocation.create!(
        company: company,
        work_location: work_location,
        ext_api_id: workplace['id']
      )
      company_work_place.update_columns(created_at: company_start_date, updated_at: company_start_date)
    end

    company.update_columns(work_location_ids: [work_location.id])
    work_location
  end

  def create_bank_config(company, bank_account_data, company_start_date, default_bank_account)
    return unless bank_account_data&.any?

    # Find ACH and Wire accounts
    ach_account = bank_account_data.find { |acc| acc['metadata']['type'] == 'ach' }
    wire_account = bank_account_data.find { |acc| acc['metadata']['type'] == 'wire' }

    # Find default account and get its type
    default_account = bank_account_data.find { |acc| acc['id'] == default_bank_account }
    default_method = default_account&.dig('metadata', 'type') || 'ach'

    # Use first account for common data
    first_account = bank_account_data.first
    bank_config = BankConfig.create!(
      company: company,
      bank_name: first_account['raw_bank_account']['institution_name'],
      account_number: "2345#{first_account['raw_bank_account']['account_number_last_four']}",
      routing_number_ach: ach_account&.dig('raw_bank_account', 'routing_number'),
      routing_number_wire: wire_account&.dig('raw_bank_account', 'routing_number'),
      account_type: first_account['raw_bank_account']['subtype'],
      ext_api_id_ach: ach_account&.dig('id'),
      ext_api_id_wire: wire_account&.dig('id'),
      default_method: default_method,
      authorized: first_account['status'] == 'ownership_verified',
      active: true
    )
    bank_config.update_columns(created_at: company_start_date, updated_at: company_start_date) if bank_config.persisted?
  end

  def create_payroll_config(company, company_data, company_start_date)
    # Get pay schedules from CheckHQ
    check_hq_service = CheckHqCompanyService.new
    schedules_response = check_hq_service.list_pay_schedules(company_data['id'])

    schedule_id = schedules_response[:success] && schedules_response[:data]['results']&.any? ? schedules_response[:data]['results'].first['id'] : nil

    # Delete draft payrolls in background
    DeleteDraftPayrollsJob.perform_later(company_data['id'])
    payroll_config = PayrollConfig.find_or_create_by(company: company) do |config|
      config.frequency = company_data['pay_frequency']
      config.period = 'in_arrears'
      config.start_date = Date.parse(company_data['start_date'])
      config.check_start_number = 1001
      config.calculation_mode = 'in_arrears'
      config.active = true
      config.ext_api_id = schedule_id
    end
    payroll_config.update_columns(created_at: company_start_date, updated_at: company_start_date) if payroll_config.persisted?
  end

  def create_tax_parameters(company, tax_params_data, company_start_date)
    tax_params_data.each do |tax_param|
      value_data = build_tax_param_value_data(tax_param)
      update_company_fein_if_needed(company, tax_param)

      CompanyTaxParameter.create!(
        company: company,
        ext_api_id: tax_param['id'],
        tax_param_details: tax_param,
        tax_param_value: value_data.to_json,
        created_at: company_start_date,
        updated_at: company_start_date
      )
    end
  end

  def build_tax_param_value_data(tax_param)
    return {} if tax_param['setting'].nil?

    {
      value: tax_param['setting']['value'],
      applied_for: tax_param['setting']['applied_for'] || false
    }
  end

  def update_company_fein_if_needed(company, tax_param)
    return unless tax_param['label'] == 'Federal Employer Identification Number (FEIN)'
    return if tax_param['setting'].nil?

    company.update_columns(fein: tax_param['setting']['value'])
  end

  def create_employees(company, employee_data, work_location)
    employee_data.each do |employee|
      user_profile = create_employee_profile(employee)
      create_employee_address(user_profile, employee)
      company_member = create_employee_membership(company, user_profile, employee)
      payee = create_checkhq_employee_payee(company_member, employee, work_location)

      create_employee_payment_config(payee, employee, user_profile)
      create_employee_tax_profiles(payee, employee)
      create_employee_engagement(payee)
    end
  end

  def create_employee_profile(employee)
    UserProfile.find_or_create_by(email: employee['email']) do |profile|
      profile.first_name = employee['first_name']
      profile.last_name = employee['last_name']
      profile.dob = employee['dob'].present? ? Date.parse(employee['dob']) : nil
      profile.ssn = "234-56-#{employee['ssn_last_four']}"
      profile.phone_no = "555#{rand(1_000_000..9_999_999)}"
      profile.gender = %w[male female].sample
      profile.legal_status = 'citizen'
      profile.active = true
    end
  end

  def create_employee_address(user_profile, employee)
    return unless employee['residence']

    user_profile.addresses.find_or_create_by(address_type: 'primary') do |address|
      address.address_line_1 = employee['residence']['line1']
      address.address_line_2 = employee['residence']['line2']
      address.city = employee['residence']['city']
      address.state = employee['residence']['state']
      address.zip_code = employee['residence']['postal_code']
      address.country = employee['residence']['country'] || 'US'
      address.active_from = Date.parse(employee['start_date'])
    end
  end

  def create_employee_membership(company, user_profile, employee)
    employee_role = AccessRole.find_by(role_type: 'employee') || AccessRole.first
    start_date = Date.parse(employee['start_date'])
    company_member = CompanyMember.find_or_create_by(profile: user_profile, company: company) do |member|
      member.invited_at = start_date
      member.joined_at = start_date + 1.hour
      member.access_role = employee_role
      member.ext_api_id = employee['id']
    end
    company_member.save! if company_member.new_record?
    company_member
  end

  def create_checkhq_employee_payee(company_member, employee, work_location)
    Payee.find_or_create_by(payable: company_member) do |payee|
      payee.payee_type = 'employee'
      payee.work_location = work_location
      payee.job_start_date = Date.parse(employee['start_date']) + 2.days
      payee.job_end_date = employee['termination_date'] ? Date.parse(employee['termination_date']) : nil
      payee.ext_api_id = employee['id']
    end
  end

  def create_employee_payment_config(payee, employee, user_profile)
    bank_account_service = CheckHqBankAccountService.new
    employee_bank_response = bank_account_service.get_employee_bank_accounts(employee['id'])
    return unless employee_bank_response[:success] && employee_bank_response[:data].any?

    bank_account = employee_bank_response[:data].first
    PaymentConfig.find_or_create_by(paymentable: payee) do |config|
      config.bank_name = bank_account['raw_bank_account']['institution_name']
      config.bank_account_number = "2345#{bank_account['raw_bank_account']['account_number_last_four']}"
      config.routing_number = bank_account['raw_bank_account']['routing_number']
      config.account_type = bank_account['raw_bank_account']['subtype']
      config.ext_api_id = bank_account['id']
      config.account_holder_name = "#{user_profile.first_name} #{user_profile.last_name}"
      config.payment_method = 'direct_deposit'
    end
  end

  def list_companies
    cmp_service = CheckHqCompanyService.new
    cmp_service.list_companies
  end

  def list_cognito_users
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

    loop do
      response = client.list_users(
        user_pool_id: user_pool_id,
        pagination_token: next_token
      )

      users.concat(response.users)
      next_token = response.pagination_token
      break unless next_token
    end

    emails = users.filter_map do |cognito_user|
      cognito_user.attributes.find { |attr| attr.name == 'email' }&.value
    end

    puts "Found #{users.count} users in Cognito"
    emails
  end

  def filter_companies_by_cognito_emails(cognito_emails)
    service = CheckHqCompanyService.new
    result = service.list_companies_grouped_by_email
    return {} unless result[:success]

    result[:data].slice(*cognito_emails)
  end

  def create_employee_tax_profiles(payee, employee)
    form_service = CheckHqFormService.new
    begin
      employee_forms_response = form_service.get_employee_forms(employee['id'])
      employee_forms = employee_forms_response['results'] || []
      puts "Found #{employee_forms.length} forms for employee #{employee['id']}"

      employee_forms.each do |form_data|
        create_tax_profile_from_form(payee, employee, form_data, form_service)
      end
    rescue StandardError => e
      puts "Error fetching employee forms for employee #{employee['id']}: #{e.message}"
    end
  end

  def create_tax_profile_from_form(payee, employee, form_data, form_service)
    form = form_data['form']
    puts "Creating tax profile for form #{form['id']} - #{form['jurisdiction_name']}"
    tax_profile = TaxProfile.find_or_create_by(payee: payee, ext_api_id: form['id']) do |profile|
      profile.jurisdiction = form['jurisdiction_name']
      profile.form_url = form['link']
      profile.active = true
    end

    update_tax_profile_with_form_details(tax_profile, employee, form, form_service)
  end

  def update_tax_profile_with_form_details(tax_profile, employee, form, form_service)
    form_details = form_service.get_form_details(employee['id'], form['id'])
    form_data_array = form_details['parameters'].map do |param|
      { 'name' => param['name'], 'value' => param['value'] }
    end

    tax_profile.update!(
      form_parameters: form_details,
      form_data: form_data_array,
      submitted: true
    )
    puts "Tax profile updated successfully for form #{form['id']}"
  rescue StandardError => e
    puts "Error fetching form details for employee #{employee['id']}, form #{form['id']}: #{e.message}"
  end

  def create_employee_engagement(payee)
    engagement = create_basic_engagement(payee)
    return unless engagement.persisted?

    update_engagement_benefits(engagement)
    create_employee_documents(payee)
    create_union_configuration(engagement)
    create_pay_rates(engagement)
    return unless payee.onboarding_complete?

    payee.update!(onboarded: true)
  end

  def create_basic_engagement(payee)
    InternalPayeeEngagement.find_or_create_by(payee: payee) do |eng|
      eng.benefits = {
        '401k' => {
          'optin' => true,
          'percentage' => rand(3.0..5.0).round(1)
        }
      }
    end
  end

  def update_engagement_benefits(engagement)
    return if engagement.benefits&.dig('401k', 'optin')

    engagement.update!(
      benefits: {
        '401k' => {
          'optin' => true,
          'percentage' => rand(3.0..5.0).round(1)
        }
      }
    )
  end

  def create_employee_documents(payee)
    uploader = payee.payable.company.owned_by
    create_w4_document(payee, uploader)
    create_i9_document(payee, uploader)
  end

  def create_w4_document(payee, uploader)
    return if Document.exists?(documentable: payee, document_category: 'payee_tax_form', document_type: 'w4_form')

    doc = Document.new(documentable: payee, document_category: 'payee_tax_form', document_type: 'w4_form', uploaded_by: uploader)
    doc.file.attach(io: demo_pdf_io, filename: 'w4.pdf', content_type: 'application/pdf')
    doc.save!
  end

  def create_i9_document(payee, uploader)
    return if Document.exists?(documentable: payee, document_category: 'payee_tax_form', document_type: 'i9_form')

    doc = Document.new(documentable: payee, document_category: 'payee_tax_form', document_type: 'i9_form', uploaded_by: uploader)
    doc.file.attach(io: demo_pdf_io, filename: 'i9.pdf', content_type: 'application/pdf')
    doc.save!
  end

  def create_union_configuration(engagement)
    union = Union.find_or_create_by(name: "Actors' Equity Association") do |u|
      u.code = 'AEA'
    end
    principal_actor_role = AccessRole.find_by(name: 'Principal Actor', category: 'union')
    PayeeUnionConfig.find_or_create_by(internal_payee_engagement: engagement) do |config|
      config.union_association_id = union.id
      config.job_title_id = principal_actor_role&.id || AccessRole.first&.id || 1
      config.is_union_member = true
      config.role = 'Principal Actor'
      config.department = 'AEA-Performance'
    end
  end

  def create_pay_rates(engagement)
    PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'Weekly', earning_code: 'salary_performance', cost_code: '4104') do |rate|
      rate.amount = rand(5000..7500)
      rate.classification = 'default'
    end

    PayeePayRate.find_or_create_by(internal_payee_engagement: engagement, period: 'Weekly', earning_code: 'salary_rehearsal', cost_code: '4104') do |rate|
      rate.amount = rand(2500..5500)
      rate.classification = 'other'
    end
  end

  def create_contractors(company, company_id, work_location)
    contractor_service = CheckHqContractorService.new
    contractor_response = contractor_service.get_contractors(company_id)
    return unless contractor_response[:success]

    contractor_data = contractor_response[:data]
    puts "Found #{contractor_data.length} contractors"

    contractor_data.each do |contractor|
      next unless %w[contractor vendor loanout].include?(contractor['metadata']['payee_type'])

      if contractor['type'] == 'individual'
        create_contractor_records(company, contractor, work_location)
      elsif contractor['type'] == 'business'
        create_business_contractor_records(company, contractor, work_location)
      end
    end
  end

  def create_contractor_records(company, contractor, work_location)
    user_profile = create_contractor_profile(contractor)
    create_contractor_address(user_profile, contractor)
    company_member = create_contractor_membership(company, user_profile, contractor)
    payee = create_checkhq_contractor_payee(company_member, contractor, work_location)
    create_contractor_payment_config(payee, contractor, user_profile)
    create_contractor_tax_profiles(payee, contractor)
    create_w9_document(payee)
    return unless payee.onboarding_complete?

    payee.update!(onboarded: true)
  end

  def create_contractor_profile(contractor)
    UserProfile.find_or_create_by(email: contractor['email']) do |profile|
      profile.first_name = contractor['first_name']
      profile.last_name = contractor['last_name']
      profile.dob = Date.parse(contractor['dob'])
      profile.ssn = "234-56-#{contractor['ssn_last_four']}"
      profile.phone_no = "555#{rand(1_000_000..9_999_999)}"
      profile.gender = %w[male female].sample
      profile.legal_status = 'citizen'
      profile.active = true
    end
  end

  def create_contractor_address(user_profile, contractor)
    return unless contractor['address']

    user_profile.addresses.find_or_create_by(address_type: 'primary') do |address|
      address.address_line_1 = contractor['address']['line1']
      address.address_line_2 = contractor['address']['line2']
      address.city = contractor['address']['city']
      address.state = contractor['address']['state']
      address.zip_code = contractor['address']['postal_code']
      address.country = contractor['address']['country'] || 'US'
      address.active_from = Date.parse(contractor['start_date'])
    end
  end

  def create_contractor_membership(company, user_profile, contractor)
    payee_start_date = Date.parse(contractor['start_date'])
    company_member = CompanyMember.find_or_create_by(profile: user_profile, company: company) do |member|
      member.invited_at = payee_start_date
      member.joined_at = payee_start_date + 1.minute
      member.ext_api_id = contractor['id']
    end
    company_member.save! if company_member.new_record?
    company_member
  end

  def create_checkhq_contractor_payee(company_member, contractor, work_location)
    Payee.find_or_create_by(payable: company_member) do |payee|
      payee.payee_type = contractor['metadata']['payee_type']
      payee.work_location = work_location
      payee.job_start_date = Date.parse(contractor['start_date']) + 2.days
      payee.job_end_date = contractor['termination_date'] ? Date.parse(contractor['termination_date']) : nil
      payee.ext_api_id = contractor['id']
    end
  end

  def create_contractor_payment_config(payee, contractor, user_profile)
    bank_account_service = CheckHqBankAccountService.new
    contractor_bank_response = bank_account_service.get_contractor_bank_accounts(contractor['id'])
    return unless contractor_bank_response[:success] && contractor_bank_response[:data].any?

    bank_account = contractor_bank_response[:data].first
    PaymentConfig.find_or_create_by(paymentable: payee) do |config|
      config.bank_name = bank_account['raw_bank_account']['institution_name']
      config.bank_account_number = "2345#{bank_account['raw_bank_account']['account_number_last_four']}"
      config.routing_number = bank_account['raw_bank_account']['routing_number']
      config.account_type = bank_account['raw_bank_account']['subtype']
      config.ext_api_id = bank_account['id']
      config.account_holder_name = "#{user_profile.first_name} #{user_profile.last_name}"
      config.payment_method = 'direct_deposit'
    end
  end

  def create_contractor_tax_profiles(payee, contractor)
    form_service = CheckHqFormService.new
    begin
      contractor_forms_response = form_service.get_contractor_forms(contractor['id'])
      contractor_forms = contractor_forms_response['results'] || []
      puts "Found #{contractor_forms.length} forms for contractor #{contractor['id']}"

      contractor_forms.each do |form_data|
        create_contractor_tax_profile_from_form(payee, contractor, form_data, form_service)
      end
    rescue StandardError => e
      puts "Error fetching contractor forms for contractor #{contractor['id']}: #{e.message}"
    end
  end

  def create_contractor_tax_profile_from_form(payee, contractor, form_data, form_service)
    form = form_data['form']
    puts "Creating tax profile for contractor form #{form['id']} - #{form['jurisdiction_name']}"
    tax_profile = TaxProfile.find_or_create_by(payee: payee, ext_api_id: form['id']) do |profile|
      profile.jurisdiction = form['jurisdiction_name']
      profile.form_url = form['link']
      profile.active = true
    end

    update_contractor_tax_profile_with_form_details(tax_profile, contractor, form, form_service)
  end

  def update_contractor_tax_profile_with_form_details(tax_profile, contractor, form, form_service)
    form_details = form_service.get_contractor_form_details(contractor['id'], form['id'])
    form_data_array = form_details['parameters'].map do |param|
      { 'name' => param['name'], 'value' => param['value'] }
    end

    tax_profile.update!(
      form_parameters: form_details,
      form_data: form_data_array,
      submitted: true
    )
    puts "Contractor tax profile updated successfully for form #{form['id']}"
  rescue StandardError => e
    puts "Error fetching contractor form details for contractor #{contractor['id']}, form #{form['id']}: #{e.message}"
  end

  def create_business_contractor_records(company, contractor, work_location)
    primary_contact = create_business_primary_contact(contractor)
    business_profile = create_business_profile(contractor, primary_contact)
    create_business_address(business_profile, contractor)
    external_member = create_external_company_member(company, business_profile, contractor)
    payee = create_business_contractor_payee(external_member, contractor, work_location)
    create_contractor_payment_config(payee, contractor, primary_contact)
    create_contractor_tax_profiles(payee, contractor)
    create_w9_document(payee)

    if contractor['metadata']['payee_type'] == 'loanout'
      create_loanout_engagement(payee)
    end

    return unless payee.onboarding_complete?

    payee.update!(onboarded: true)
  end

  def create_business_primary_contact(contractor)
    UserProfile.find_or_create_by(email: contractor['email']) do |user|
      user.first_name = contractor['first_name']
      user.last_name = contractor['last_name']
      user.active = true
    end
  end

  def create_business_profile(contractor, primary_contact)
    BusinessProfile.find_or_create_by(email: contractor['email']) do |bp|
      bp.company_name = contractor['business_name']
      bp.fein = contractor['ein']
      bp.primary_contact = primary_contact
    end
  end

  def create_business_address(business_profile, contractor)
    return unless contractor['address']

    business_profile.addresses.find_or_create_by(address_type: 'primary') do |address|
      address.address_line_1 = contractor['address']['line1']
      address.address_line_2 = contractor['address']['line2']
      address.city = contractor['address']['city']
      address.state = contractor['address']['state']
      address.zip_code = contractor['address']['postal_code']
      address.country = contractor['address']['country'] || 'US'
      address.active_from = contractor['start_date'] ? Date.parse(contractor['start_date']) : Time.zone.now
    end
  end

  def create_external_company_member(company, business_profile, contractor)
    payee_type = contractor['metadata']['payee_type'] || 'contractor'
    external_member = ExternalCompanyMember.find_or_create_by(company: company, business_profile: business_profile) do |member|
      member.member_type = payee_type == 'loanout' ? 'loan_out' : 'contractor'
      member.ext_api_id = contractor['id']
    end

    if payee_type == 'loanout'
      loanout_user = create_loanout_user(contractor)
      external_member.update!(user_profile: loanout_user)
    end

    external_member
  end

  def create_loanout_user(contractor)
    email = "#{contractor['first_name']}#{contractor['ein']}@example.com"
    user_profile = UserProfile.find_or_create_by(email: email) do |user|
      user.first_name = contractor['first_name']
      user.last_name = contractor['last_name']
      user.ssn = "123-45-#{rand(1000..9999)}"
      user.gender = %w[male female].sample
      user.phone_no = "555#{rand(1_000_000..9_999_999)}"
      user.dob = rand(20..50).years.ago
      user.legal_status = 'citizen'
      user.active = true
    end

    create_loanout_user_address(user_profile, contractor)
    user_profile
  end

  def create_loanout_user_address(user_profile, contractor)
    return unless contractor['address']

    user_profile.addresses.find_or_create_by(address_type: 'primary') do |address|
      address.address_line_1 = contractor['address']['line1']
      address.address_line_2 = contractor['address']['line2']
      address.city = contractor['address']['city']
      address.state = contractor['address']['state']
      address.zip_code = contractor['address']['postal_code']
      address.country = contractor['address']['country'] || 'US'
      address.active_from = Date.parse(contractor['start_date'])
    end
  end

  def create_business_contractor_payee(external_member, contractor, work_location)
    Payee.find_or_create_by(payable: external_member) do |payee|
      payee.payee_type = contractor['metadata']['payee_type'] || 'contractor'
      payee.work_location = work_location
      payee.job_start_date = Date.parse(contractor['start_date']) + 2.days
      payee.job_end_date = contractor['termination_date'] ? Date.parse(contractor['termination_date']) : nil
      payee.ext_api_id = contractor['id']
    end
  end

  def create_loanout_engagement(payee)
    engagement = create_basic_engagement(payee)
    return unless engagement.persisted?

    update_engagement_benefits(engagement)
    create_union_configuration(engagement)
    create_pay_rates(engagement)
  end

  def create_w9_document(payee)
    return unless payee.contractor? || payee.loanout? || payee.vendor?
    return if Document.exists?(documentable: payee, document_category: 'payee_tax_form', document_type: 'w9_form')

    uploader = payee.payable.company.owned_by
    doc = Document.new(documentable: payee, document_category: 'payee_tax_form', document_type: 'w9_form', uploaded_by: uploader)
    doc.file.attach(io: demo_pdf_io, filename: 'w9.pdf', content_type: 'application/pdf')
    doc.save!
    puts "✓ Created #{payee.payee_type} onboarding documents"
  end

  def finalize_company_setup(company, data, company_start_date)
    stage = company.onboarding_stages.find_or_create_by(stage_key: 'invite_admins')
    stage.update!(status: 'skipped', skipped_at: company_start_date, updated_by: @owner)

    complete_all_onboarding_stages(company, @owner)
    approve_company(company, @owner, company_start_date)
    update_company_authorization_status(company)

    puts "Company created successfully with ID: #{company.id}"
    puts "Created #{data[:workplace_data].length} company work location associations"
    puts 'Created bank config'
    puts "Created #{data[:tax_params_data].length} tax parameters"
    puts "Created #{data[:employee_data].length} employees"
  end

  def complete_all_onboarding_stages(company, owner)
    all_stages = Company::REQUIRED_STAGES + Company::OPTIONAL_STAGES
    all_stages.each do |stage_key|
      stage = company.onboarding_stages.find_or_create_by(stage_key: stage_key) do |s|
        s.status = 'pending'
        s.updated_by = owner
      end
      stage.update!(status: 'completed', completed_at: Time.current, updated_by: owner)
    end
    puts '✓ Completed all onboarding stages'
  end

  def approve_company(company, owner, company_start_date)
    company_review = company.company_review
    if company_review
      company_review.update!(
        status: 'approved', review_notes: 'CheckHQ import - auto approved',
        reviewed_by_id: owner.id, submitted_at: company_start_date, reviewed_at: company_start_date
      )
      company_review.update_columns(created_at: company_start_date, updated_at: company_start_date)
    end

    begin
      CompanyApprovalJob.perform_now(company.id)
      company.reload
      puts company.approved? ? '✓ Approved company via job' : '⚠ Company approval job ran but not approved'
    rescue StandardError => e
      puts "❌ Company approval job failed: #{e.message}"
      company.update!(approved: true)
      puts '✓ Approved company directly as fallback'
    end
  end

  private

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

  def create_cost_code_config(company)
    # Create company cost code config from boilerplate
    boilerplate = CompanyCostCodeConfig.boilerplate.first
    return unless boilerplate

    CompanyCostCodeConfig.find_or_create_by(company: company, code_type: 'custom') do |config|
      config.data = boilerplate.data.deep_dup
    end

    puts '✅ Created cost code configuration'
  end

  def update_company_authorization_status(company)
    return if company.ext_api_id.blank?

    check_hq_service = CheckHqCompanyService.new
    result = check_hq_service.get_company(company.ext_api_id)

    return unless result[:success]

    company_data = result[:data]
    blocking_steps = company_data.dig('onboard', 'blocking_steps') || []

    company.update!(
      bank_authorized: blocking_steps.exclude?('bank_account'),
      filing_authorized: blocking_steps.exclude?('filing_authorization')
    )

    puts "✓ Updated company authorization status - Bank: #{company.bank_authorized?}, Filing: #{company.filing_authorized?}"
  rescue StandardError => e
    puts "⚠ Failed to update company authorization status: #{e.message}"
  end

  def map_checkhq_business_type(business_type)
    case business_type
    when 'llc'
      'Limited Liability Company'
    when 'sole_proprietorship'
      'Single-member LLC/Sole Proprietor'
    when 'c_corporation'
      'Corporation'
    when 'partnership'
      'Limited Partnership'
    else
      'Limited Liability Company'
    end
  end
end
