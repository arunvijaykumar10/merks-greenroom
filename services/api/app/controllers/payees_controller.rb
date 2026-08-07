class PayeesController < ApplicationController
  include SecureParams
  include Pagy::Backend
  include PayeeFiltering
  include PayrollConstants
  include StageManageable

  NON_EMPLOYEE_TYPES = [PAYEE_TYPES[:loanout], PAYEE_TYPES[:vendor], PAYEE_TYPES[:contractor]].freeze
  CONTRACTOR_VENDOR_TYPES = [PAYEE_TYPES[:contractor], PAYEE_TYPES[:vendor]].freeze
  EMPLOYEE_LOANOUT_TYPES = [PAYEE_TYPES[:employee], PAYEE_TYPES[:loanout]].freeze

  before_action :set_company, only: %i[index create show send_manual_onboarding_complete]
  before_action :set_payee, only: %i[show update send_manual_onboarding_complete send_custom_message]
  before_action :set_company_from_payee, only: %i[update]

  def index
    authorize @company, :show?

    payees = build_base_payees
    payees = apply_search_filter(payees) if params[:search].present?
    payees = apply_custom_filters(payees)
    payees = apply_standard_filters(payees)
    payees = apply_tab_filter(payees)
    payees = apply_sorting(payees)
    items_per_page = params[:limit]&.to_i || 25
    @pagy, @payees = pagy(payees.includes(:union_transition_acknowledgment), limit: items_per_page, page: params[:page] || 1)
    @tab_counts = calculate_tab_counts
  end

  def show
    authorize @payee

    @engagement = @payee.internal_payee_engagement if @payee.employee? || @payee.loanout?
    render :show
  end

  def create
    authorize @company, :create_payee?

    @payee = Payee.new(payee_params.merge(payable: create_payable))

    if @payee.save
      # Store Check HQ employee/contractor ID if it was created
      if params[:payee][:payee_type] == 'employee'
        raise StandardError, 'Failed to create employee in Check HQ - no employee ID returned' if @check_hq_employee_id.blank?

        @payee.update_column(:ext_api_id, @check_hq_employee_id)
        Rails.logger.info "Stored Check HQ employee ID: #{@check_hq_employee_id} for payee: #{@payee.id}"

      elsif NON_EMPLOYEE_TYPES.include?(params[:payee][:payee_type])
        raise StandardError, 'Failed to create contractor in Check HQ - no contractor ID returned' if @check_hq_contractor_id.blank?

        @payee.update_column(:ext_api_id, @check_hq_contractor_id)
        Rails.logger.info "Stored Check HQ contractor ID: #{@check_hq_contractor_id} for payee: #{@payee.id}"

      end

      post_create_actions
      create_tax_profiles_after_payee_creation
      # Mark onboard_people stage as completed if company has onboarded payees
      update_onboard_people_stage_status

      render :show, status: :created
    else
      render json: {
        status: 'error',
        message: 'Failed to create payee',
        errors: @payee.errors.full_messages
      }, status: :unprocessable_content
    end
  rescue ArgumentError => e
    render json: {
      status: 'error',
      message: e.message
    }, status: :unprocessable_content
  end

  def update
    authorize @payee

    begin
      update_payable(@payee) if params[:payable].present?

      if params[:payee].present? && !@payee.update(payee_params)
        return render json: {
          status: 'error',
          message: 'Failed to update payee',
          errors: @payee.errors.full_messages
        }, status: :unprocessable_content
      end

      post_create_actions if params[:payee].present?
      update_representatives_if_needed if params[:payee].present?
      @engagement = @payee.internal_payee_engagement if @payee.employee? || @payee.loanout?
      @payee.check_and_update_onboarded_status

      update_onboard_people_stage_status

      render :show
    rescue ArgumentError => e
      render json: {
        status: 'error',
        message: e.message
      }, status: :unprocessable_content
    end
  end

  def send_manual_onboarding_complete
    authorize @payee

    if @payee.send_manual_onboarding_complete(
      attachments: params[:attachments] || [],
      cc_emails: params[:cc_emails] || []
    )
      render json: { message: 'Manual onboarding completion notification sent' }
    else
      render json: { error: 'Unable to send email' }, status: :unprocessable_content
    end
  end

  def send_custom_message
    authorize @payee

    return render json: { error: 'Subject is required' }, status: :unprocessable_content if params[:subject].blank?

    return render json: { error: 'Message is required' }, status: :unprocessable_content if params[:message].blank?

    attachments = process_attachments(params[:attachments] || [])

    if @payee.send_custom_message(
      subject: params[:subject],
      message: params[:message],
      attachments: attachments,
      cc_emails: params[:cc_emails] || []
    )
      render json: { message: 'Custom message sent successfully' }
    else
      render json: { error: 'Unable to send custom message' }, status: :unprocessable_content
    end
  end

  private

  def apply_sorting(payees)
    sort_by = params[:sort_by]&.to_s&.strip
    sort_direction = params[:sort_direction]&.to_s&.strip&.downcase

    return payees.order(created_at: :desc) if sort_by.blank?

    direction = %w[asc desc].include?(sort_direction) ? sort_direction.to_sym : :desc

    case sort_by
    when 'job_title'
      payees.order(payee_type: direction)
    when 'start_date'
      payees.order(job_start_date: direction)
    when 'created_at', 'updated_at', 'job_start_date', 'job_end_date', 'payee_type'
      payees.order(sort_by.to_sym => direction)
    else
      payees.order(created_at: :desc)
    end
  end

  def apply_tab_filter(payees)
    return payees if params[:tab].blank?

    case params[:tab]
    when 'employee'
      payees.where(payee_type: 'employee')
    when 'loanout'
      payees.where(payee_type: 'loanout')
    when 'vendor'
      payees.where(payee_type: 'vendor')
    when 'contractor'
      payees.where(payee_type: 'contractor')
    else
      payees
    end
  end

  def calculate_tab_counts
    base_payees = build_base_payees
    base_payees = apply_search_filter(base_payees) if params[:search].present?
    base_payees = apply_custom_filters(base_payees)
    base_payees = apply_standard_filters(base_payees)

    counts_by_type = base_payees.group(:payee_type).count
    total_count = base_payees.count

    {
      all: total_count,
      employee: counts_by_type['employee'] || 0,
      loanout: counts_by_type['loanout'] || 0,
      vendor: counts_by_type['vendor'] || 0,
      contractor: counts_by_type['contractor'] || 0
    }
  end

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = Company.find(id)
  rescue ActiveRecord::RecordNotFound
    render json: {
      status: 'error',
      message: 'Company not found'
    }, status: :not_found
  end

  def set_payee
    return unless validate_numeric_id(:id)

    @payee = find_company_scoped_payee(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: {
      status: 'error',
      message: 'Payee not found'
    }, status: :not_found
  end

  def find_company_scoped_payee(payee_id)
    Payee.find(payee_id)
  end

  def set_company_from_payee
    @company = @payee.payable.company
  end

  def update_onboard_people_stage_status
    # Mark onboard_people stage as completed if company has onboarded payees
    if @payee.onboarded? && @company.payees.exists?(onboarded: true)
      mark_stage_status(@company, 'onboard_people', 'complete')
    elsif @company.payees.exists? && !@company.payees.exists?(onboarded: true)
      mark_stage_status(@company, 'onboard_people', 'partially_complete')
    end
  end

  def create_payable
    case params[:payee][:payee_type]
    in 'employee' then create_company_member
    in 'loanout' then create_external_company_member
    in 'vendor' | 'contractor'
      # For vendor/contractor, check if business_profile is provided
      if params[:payable][:business_profile].present?
        create_external_company_member
      elsif params[:payable][:profile].present?
        create_company_member
      else
        raise ArgumentError, 'Either profile or business_profile must be provided'
      end
    else
      raise ArgumentError, 'Invalid payee_type'
    end
  end

  def create_company_member
    validate_email_conflict(params[:payable][:profile][:email])
    user_profile = upsert_user_profile(params[:payable][:profile])
    if params[:payable][:profile][:address].present?
      create_address(user_profile, params[:payable][:profile][:address])
    end
    company_member = CompanyMember.create!(
      profile: user_profile,
      company: @company,
      access_role_id: resolve_access_role_id(params[:payable][:access_role]),
      invited_at: Time.current,
      joined_at: Time.current
    )
    # Create employee in Check HQ if payee_type is employee
    if params[:payee][:payee_type] == 'employee'
      create_check_hq_employee(user_profile)
    # Create contractor in Check HQ for vendor/contractor with individual profile
    elsif CONTRACTOR_VENDOR_TYPES.include?(params[:payee][:payee_type])
      create_check_hq_contractor_individual(user_profile)
    end

    company_member
  end

  def create_external_company_member
    business_profile = upsert_business_profile(params[:payable][:business_profile])
    create_address(business_profile, params[:payable][:business_profile][:address])

    external_member = ExternalCompanyMember.create!(
      company: @company,
      business_profile: business_profile,
      member_type: params[:payee][:payee_type]
    )

    if params[:payable][:profile].present?
      user_profile = upsert_user_profile(params[:payable][:profile])
      create_address(user_profile, params[:payable][:profile][:address])
      external_member.update!(user_profile: user_profile)
    end

    # Create contractor in Check HQ for loanout/vendor/contractor
    if NON_EMPLOYEE_TYPES.include?(params[:payee][:payee_type])
      create_check_hq_contractor_business(business_profile)
    end

    external_member
  end

  def update_payable(payee)
    if payee.payable_type == 'CompanyMember'
      update_company_member(payee)
    elsif payee.payable_type == 'ExternalCompanyMember'
      update_external_company_member(payee)
    end
  end

  def update_company_member(payee)
    update_profile_if_present(payee) if params[:payable][:profile].present?
    update_access_role_if_present(payee) if params[:payable][:access_role].present?
  end

  def update_profile_if_present(payee)
    validate_representative_email_conflict(payee, params[:payable][:profile][:email])
    payee.payable.profile.update!(params[:payable][:profile].permit(
                                    :first_name, :last_name, :email, :dob, :gender, :ssn, :phone_no, :legal_status
                                  ))

    create_address(payee.payable.profile, params[:payable][:profile][:address]) if params[:payable][:profile][:address].present?
    update_check_hq_and_tax_profiles(payee)
  end

  def update_check_hq_and_tax_profiles(payee)
    case payee.payee_type
    when 'employee'
      update_check_hq_employee(payee.payable.profile, payee)
    when 'vendor', 'contractor'
      update_check_hq_contractor_individual(payee.payable.profile, payee)
    else
      nil
    end

    create_tax_profiles_for_payee(payee) if should_create_tax_profiles?(payee)
  end

  def should_create_tax_profiles?(payee)
    params[:payable][:profile][:address].present? && payee.ext_api_id.present?
  end

  def update_access_role_if_present(payee)
    payee.payable.update!(access_role_id: resolve_access_role_id(params[:payable][:access_role]))
  end

  def update_external_company_member(payee)
    if params[:payable][:business_profile].present?
      business_profile = payee.payable.business_profile
      business_profile.update!(params[:payable][:business_profile].permit(
                                 :company_name, :fein, :email
                               ))

      handle_primary_contact(business_profile, params[:payable][:business_profile])

      create_address(business_profile, params[:payable][:business_profile][:address]) if params[:payable][:business_profile][:address].present?

      # Update contractor in Check HQ for loanout/vendor/contractor
      if NON_EMPLOYEE_TYPES.include?(payee.payee_type)
        update_check_hq_contractor_business(business_profile, payee)
        create_tax_profiles_for_payee(payee) if params[:payable][:business_profile][:address].present? && payee.ext_api_id.present?
      end
    end
    if params[:payable][:profile].present?
      user_profile = upsert_user_profile(params[:payable][:profile])
      create_address(user_profile, params[:payable][:profile][:address])
      payee.payable.update!(user_profile: user_profile)
    end
    payee.payable.update!(params[:payable].permit(:member_type, :access_role))
  end

  def payee_params
    permitted_params = params.expect(
      payee: [:payee_type, :job_start_date, :job_end_date, :onboarded, :work_location_id,
              { i9_data: %i[document_number document_issuing_authority document_expiration_date not_expired document document_type] }]
    )

    # Clear i9_data for non-employee types
    permitted_params[:i9_data] = {} if permitted_params[:payee_type].in?(NON_EMPLOYEE_TYPES)

    permitted_params
  end

  def post_create_actions
    create_internal_payee_engagement if needs_internal_engagement?
    attach_i9_document(@payee)
    @payee.check_and_update_onboarded_status
  end

  def create_tax_profiles_after_payee_creation
    return if @payee.blank?

    # Check if address is present and ext_api_id exists
    has_address = case @payee.payable_type
                  when 'CompanyMember'
                    @payee.payable.profile.addresses.any?
                  when 'ExternalCompanyMember'
                    @payee.payable.business_profile.addresses.any?
                  else
                    false
                  end

    create_tax_profiles_for_payee(@payee) if has_address && @payee.ext_api_id.present?
  end

  def needs_internal_engagement?
    @payee.payee_type.in?(EMPLOYEE_LOANOUT_TYPES)
  end

  def create_internal_payee_engagement
    return if @payee.internal_payee_engagement.present?

    @engagement = @payee.create_internal_payee_engagement!
  end

  def attach_i9_document(payee)
    return unless params[:payee][:i9_data]&.dig(:document)

    payee.validation_document.attach(params[:payee][:i9_data][:document])
  end

  def upsert_user_profile(profile_params)
    if profile_params[:id].present?
      user_profile = UserProfile.find(profile_params[:id])
      user_profile.update!(profile_params.permit(
                             :first_name, :last_name, :email, :dob, :gender, :ssn, :phone_no, :legal_status
                           ))
      return user_profile
    end

    UserProfile.create!(profile_params.permit(
      :id, :first_name, :last_name, :email, :dob, :gender, :ssn, :phone_no, :legal_status
    ).merge(active: true))
  end

  def upsert_business_profile(profile_params)
    return BusinessProfile.find(profile_params[:id]) if profile_params[:id].present?

    validate_email_conflict(profile_params[:email])
    business_profile = BusinessProfile.create!(profile_params.permit(
                                                 :company_name, :fein, :email
                                               ))

    handle_primary_contact(business_profile, profile_params)
    business_profile
  end

  def create_address(addressable, address_params)
    return if address_params.blank?

    validation_service = AddressValidationService.new
    result = validation_service.validate_address(address_params)

    unless result[:success]
      Rails.logger.error "Address validation failed for #{addressable.class.name} #{addressable.id}: #{result[:error]}"
      raise ArgumentError, "Address validation failed: #{result[:error]}"
    end

    Address.create!(
      addressable: addressable,
      active_from: Time.current,
      **address_params.permit(:address_type, :address_line_1, :address_line_2, :city, :state, :zip_code, :country)
    )
  end

  def validate_email_conflict(email)
    return if email.blank?

    # Check if email exists in company members
    company_member = @company.company_members.joins(:profile).find_by('user_profiles.email = ?', email)
    if company_member
      raise ArgumentError, 'User with email is already admin of a company' if company_member.access_role&.role_type == 'admin'

      payee = Payee.find_by(payable: company_member)
      raise ArgumentError, 'User is already a payee of the company' if payee
    end

    # Check if email exists in external company members
    external_member = @company.external_company_members.joins(:business_profile).find_by('business_profiles.email = ?',
                                                                                         email)
    return unless external_member

    payee = Payee.find_by(payable: external_member)
    raise ArgumentError, 'User is already a payee of the company' if payee

    raise ArgumentError, 'Email is already associated with external member'
  end

  def validate_representative_email_conflict(payee, email)
    return if email.blank?

    engagement = payee.internal_payee_engagement
    return unless engagement

    representative_emails = engagement.representatives.pluck(:email)
    return unless representative_emails.include?(email)

    raise ArgumentError, "Email cannot be the same as representative's email"
  end

  def process_attachments(attachments)
    return [] if attachments.blank?

    attachments.filter_map do |attachment|
      if attachment.is_a?(String) && attachment.include?('/rails/active_storage/blobs/redirect/')
        # Handle Active Storage URLs
        process_active_storage_url(attachment)
      elsif attachment.is_a?(String)
        # Handle document type strings
        process_document_type(attachment)
      else
        nil
      end
    end
  end

  def process_active_storage_url(attachment)
    # Clean URL by removing HTML entities and quotes
    clean_url = attachment.gsub(/&quot;|&amp;quot;/, '').strip.gsub(/^["']|["']$/, '')

    # Extract signed_id from URL
    match = clean_url.match(%r{/rails/active_storage/blobs/redirect/([^/]+)})
    return nil unless match

    begin
      signed_id = match[1]
      blob = ActiveStorage::Blob.find_signed(signed_id)

      {
        filename: blob.filename.to_s,
        content: blob.service.download(blob.key),
        content_type: blob.content_type
      }
    rescue StandardError => e
      Rails.logger.error "Failed to process attachment #{attachment}: #{e.message}"
      nil
    end
  end

  def process_document_type(document_type)
    # Find the document by type for this payee
    document = @payee.documents.kept.payee_tax_forms.find_by(document_type: document_type)

    if document&.file&.attached?
      begin
        content = document.file.download

        {
          filename: document.file.filename.to_s,
          content: content,
          content_type: document.file.content_type
        }
      rescue StandardError => e
        Rails.logger.error "Failed to download file: #{e.message}"
        nil
      end
    else
      nil
    end
  rescue StandardError => e
    Rails.logger.error "Failed to process document type #{document_type}: #{e.message}"
    nil
  end

  def handle_primary_contact(business_profile, profile_params)
    return unless profile_params[:primary_contact_attributes]

    contact_attrs = profile_params[:primary_contact_attributes]

    if contact_attrs[:id].present?
      user_profile = UserProfile.find(contact_attrs[:id])
      business_profile.update!(primary_contact: user_profile)
    elsif business_profile.primary_contact
      business_profile.primary_contact.update!(contact_attrs.permit(:first_name, :last_name, :email))
    else
      user_profile = UserProfile.create!(contact_attrs.permit(:first_name, :last_name, :email).merge(active: true))
      business_profile.update!(primary_contact: user_profile)
    end
  end

  def create_check_hq_employee(user_profile)
    validate_check_hq_prerequisites
    employee_data = build_employee_data(user_profile, params[:payee][:job_start_date], params[:payee][:job_end_date])

    employee_service = CheckHqEmployeeService.new
    result = employee_service.create_employee(employee_data)

    Rails.logger.info "Check HQ Employee Result: #{result.inspect}"

    if result && result['id']
      @check_hq_employee_id = result['id']
      Rails.logger.info "Check HQ employee created with ID: #{result['id']}"
    else
      Rails.logger.warn "No employee ID found in Check HQ response: #{result.inspect}"
    end
  rescue StandardError => e
    Rails.logger.error "Check HQ employee creation failed: #{e.message}"
    raise StandardError, e.message
  end

  def update_check_hq_employee(user_profile, payee = nil)
    payee ||= @payee
    return if payee&.ext_api_id.blank?
    return unless @company.ext_api_id.present? && @company.company_work_locations.pluck(:ext_api_id).compact.any?

    # Use updated values from params if present, otherwise use existing payee values
    start_date = params[:payee]&.dig(:job_start_date) || payee.job_start_date
    end_date = params[:payee]&.dig(:job_end_date) || payee.job_end_date

    employee_data = build_employee_data(user_profile, start_date, end_date)

    employee_service = CheckHqEmployeeService.new
    employee_service.update_employee(payee.ext_api_id, employee_data)
  rescue StandardError => e
    Rails.logger.error "Check HQ employee update failed: #{e.message}"
    raise StandardError, e.message
  end

  def validate_check_hq_prerequisites
    workplace_ids = @company.company_work_locations.pluck(:ext_api_id).compact
    Rails.logger.info "Check HQ Employee Creation - Company ID: #{@company.ext_api_id}, Workplaces: #{workplace_ids}"

    if @company.ext_api_id.blank?
      raise StandardError, 'Company must be created in Check HQ before creating employees'
    end

    return if workplace_ids.any?

    raise StandardError, 'Company must have at least one workplace in Check HQ before creating employees'
  end

  def build_employee_data(user_profile, start_date, termination_date)
    workplace_ids = @company.company_work_locations.pluck(:ext_api_id).compact
    address = user_profile.addresses.primary.first || user_profile.addresses.first

    employee_data = {
      first_name: user_profile.first_name,
      last_name: user_profile.last_name,
      email: user_profile.email,
      dob: user_profile.dob,
      ssn: user_profile.ssn,
      company: @company.ext_api_id,
      workplaces: workplace_ids,
      # Todo use payee's work location to set primary_workplace if available
      primary_workplace: workplace_ids.first,
      start_date: start_date,
      termination_date: termination_date
    }

    if address
      employee_data[:residence] = {
        line1: address.address_line_1,
        line2: address.address_line_2,
        city: address.city,
        state: address.state,
        postal_code: address.zip_code
      }
    end

    employee_data
  end

  def create_tax_profiles_for_payee(payee)
    tax_profile_service = TaxProfileService.new(payee)
    tax_profile_service.create_tax_profiles
  rescue StandardError => e
    Rails.logger.error "Tax profile creation failed: #{e.message}"
    # Don't raise error to avoid blocking address update
  end

  def create_check_hq_contractor_business(business_profile)
    contractor_data = build_business_contractor_data(business_profile, is_update: false)
    handle_contractor_operation(:create, contractor_data)
  end

  def create_check_hq_contractor_individual(user_profile)
    contractor_data = build_individual_contractor_data(user_profile, is_update: false)
    handle_contractor_operation(:create, contractor_data)
  end

  def update_check_hq_contractor_business(business_profile, payee)
    return unless @company.ext_api_id.present? && @company.company_work_locations.pluck(:ext_api_id).compact.any?

    if payee.ext_api_id.present?
      contractor_data = build_business_contractor_data(business_profile, is_update: true, payee: payee)
      handle_contractor_operation(:update, contractor_data, payee.ext_api_id)
    elsif payee.is_rep && business_profile.primary_contact&.first_name.present? && business_profile.primary_contact&.last_name.present?
      # Only create contractor if payee is a representative and has primary contact info
      contractor_data = build_business_contractor_data(business_profile, is_update: false, payee: payee)
      handle_contractor_operation(:create, contractor_data)
      payee.update_column(:ext_api_id, @check_hq_contractor_id) if @check_hq_contractor_id
    end
  end

  def update_check_hq_contractor_individual(user_profile, payee)
    return unless validate_contractor_update_prerequisites(payee)

    contractor_data = build_individual_contractor_data(user_profile, is_update: true, payee: payee)
    handle_contractor_operation(:update, contractor_data, payee.ext_api_id)
  end

  def build_business_contractor_data(business_profile, is_update: false, payee: nil)
    workplace_ids = @company.company_work_locations.pluck(:ext_api_id).compact
    start_date = is_update ? (params[:payee]&.dig(:job_start_date) || payee.job_start_date) : params[:payee]['job_start_date']
    end_date = is_update ? (params[:payee]&.dig(:job_end_date) || payee.job_end_date) : params[:payee]['job_end_date']

    contractor_data = {
      company: @company.ext_api_id,
      type: 'business',
      first_name: business_profile.primary_contact&.first_name,
      last_name: business_profile.primary_contact&.last_name,
      business_name: params[:payable][:business_profile]['company_name'] || business_profile.company_name,
      start_date: start_date,
      termination_date: end_date,
      workplaces: workplace_ids,
      primary_workplace: workplace_ids.first,
      email: params[:payable][:business_profile]['email'] || business_profile.email,
      ein: params[:payable][:business_profile]['fein'] || business_profile.fein,
      payment_method_preference: 'manual',
      metadata: {
        payee_type: params[:payee][:payee_type] || payee.payee_type
      }
    }

    contractor_data[:electronic_consent] = true unless is_update

    if params[:payable][:business_profile][:address].present?
      contractor_data[:address] = build_address_data(params[:payable][:business_profile][:address])
    end

    contractor_data
  end

  def build_individual_contractor_data(user_profile, is_update: false, payee: nil)
    workplace_ids = @company.company_work_locations.pluck(:ext_api_id).compact

    start_date = is_update ? (params[:payee]&.dig(:job_start_date) || payee.job_start_date) : params[:payee]['job_start_date']
    end_date = is_update ? (params[:payee]&.dig(:job_end_date) || payee.job_end_date) : params[:payee]['job_end_date']

    primary_workplace = workplace_ids.first
    if payee&.work_location_id.present?
      work_location = @company.company_work_locations.find { |wl| wl.work_location.id == payee.work_location_id }
      primary_workplace = work_location.ext_api_id if work_location&.ext_api_id.present?
    end

    contractor_data = {
      company: @company.ext_api_id,
      type: 'individual',
      first_name: params[:payable][:profile]['first_name'] || user_profile.first_name,
      last_name: params[:payable][:profile]['last_name'] || user_profile.last_name,
      dob: params[:payable][:profile]['dob'] || user_profile.dob,
      start_date: start_date,
      termination_date: end_date,
      workplaces: workplace_ids,
      primary_workplace: primary_workplace,
      email: params[:payable][:profile]['email'] || user_profile.email,
      ssn: params[:payable][:profile]['ssn'] || user_profile.ssn,
      payment_method_preference: 'manual',
      metadata: {
        payee_type: params[:payee][:payee_type] || payee.payee_type
      }
    }

    contractor_data[:electronic_consent] = true unless is_update

    if params[:payable][:profile][:address].present?
      contractor_data[:address] = build_address_data(params[:payable][:profile][:address])
    end

    contractor_data
  end

  def build_address_data(address_params)
    {
      line1: address_params[:address_line_1],
      line2: address_params[:address_line_2],
      city: address_params[:city],
      state: address_params[:state],
      postal_code: address_params[:zip_code]
    }
  end

  def handle_contractor_operation(operation, contractor_data, contractor_id = nil)
    validate_check_hq_prerequisites if operation == :create

    contractor_service = CheckHqContractorService.new
    result = if operation == :create
               contractor_service.create_contractor(contractor_data)
             else
               contractor_service.update_contractor(contractor_id, contractor_data)
             end

    if operation == :create && result && result['id']
      @check_hq_contractor_id = result['id']
      Rails.logger.info "Check HQ contractor created with ID: #{result['id']}"
    end
  rescue StandardError => e
    Rails.logger.error "Check HQ contractor #{operation} failed: #{e.message}"
    raise StandardError, e.message
  end

  def validate_contractor_update_prerequisites(payee)
    payee.ext_api_id.present? && @company.ext_api_id.present? && @company.company_work_locations.pluck(:ext_api_id).compact.any?
  end

  def update_representatives_if_needed
    return unless @payee.employee? && @payee.internal_payee_engagement.present?
    return unless params[:payee][:job_start_date].present? || params[:payee][:work_location_id].present?

    @payee.internal_payee_engagement.representatives.kept.each do |rep|
      rep_payee = rep.payee
      next unless rep_payee

      updates = {}
      updates[:job_start_date] = @payee.job_start_date if params[:payee][:job_start_date].present? && rep_payee.job_start_date.blank?
      updates[:work_location_id] = @payee.work_location_id if params[:payee][:work_location_id].present? && rep_payee.work_location_id.blank?

      rep_payee.update(updates) if updates.any?
    end
  end
end
