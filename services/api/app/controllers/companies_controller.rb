class CompaniesController < ApplicationController
  include Pagy::Backend
  include SecureParams
  include AddressValidation
  include StageManageable

  INVALID_FEIN_ERROR = 'Invalid FEIN'.freeze

  allow_unauthenticated_access only: %i[validate_fein]

  before_action :set_company,
                only: %i[show update submit_for_review review_status timeline update_activation sync_status resolve_union_transition]
  skip_before_action :set_company_context, only: %i[index create validate_fein]

  def index
    companies = policy_scope(Company.includes(:company_review, :owned_by))
    authorize Company

    search_params = sanitize_search_params(params[:q])

    if search_params[:name_cont] && search_params[:company_type_cont]
      search_params = {
        g: {
          '0' => {
            name_cont: search_params[:name_cont],
            company_type_cont: search_params[:company_type_cont],
            m: 'or'
          }
        }
      }
    end

    @q = companies.ransack(search_params)
    companies = @q.result

    companies = apply_date_filters(companies)
    companies = apply_status_filter(companies)

    @pagy, @companies = pagy(companies.order(created_at: :desc), items: 25, page: params[:page] || 1)
    render :index
  end

  def show
    authorize @company
    render :show
  end

  def create
    authorize Company

    return render_address_validation_errors unless validate_addresses(company_params[:addresses_attributes])

    @tenant = Tenant.find_by(name: 'Trackc')
    @company = Company.new(
      name: company_params[:name],
      code: generate_company_code(company_params[:name]),
      company_type: company_params[:company_type],
      company_sub_type: company_params[:company_sub_type],
      owned_by: Current.user_profile,
      fein: company_params[:fein],
      has_class_codes: company_params[:has_class_codes],
      phone: company_params[:phone],
      addresses_attributes: company_params[:addresses_attributes] || [],
      tenant: @tenant
    )

    unless @company.save
      if @company.errors[:fein].any?
        render json: { error: 'FEIN already exists. Please enter a different FEIN.' }, status: :unprocessable_content
        return
      end
      render_company_errors
      return
    end

    create_company_member
    @company.addresses.primary.first
    authorize @company
    log_company_access(Current.user_profile, @company, 'create')
    NotificationBroadcastService.broadcast_to_super_admin(
      message: "New company #{ERB::Util.html_escape(@company.name)} has been created",
      payload: {
        type: 'company_created',
        status: 'created',
        company_id: @company.id,
        id: SecureRandom.uuid,
        company_name: @company.name,
        submitted_by: Current.user_profile.full_name,
        submitted_at: Time.current
      }
    )

    # Create audit log for company creation
    AuditLogService.create_log(
      entity_type: 'Company',
      entity_id: @company.id,
      action: :created,
      changed_by: Current.user_profile.id,
      change_details: {
        company_name: @company.name,
        company_code: @company.code,
        company_type: @company.company_type,
        created_by: Current.user_profile.full_name
      }
    )
    update_check_hq_company
    if @company.filling_status == 'complete'
      create_checkhq_signatory(@company.ext_api_id, @company.owned_by)
      update_payroll_in_checkhq
    end

    # Send welcome email for new company creation
    Mailer.welcome_email(Current.user_profile, @company, base_url: frontend_base_url).deliver_now

    # Mark company_details stage as completed based on filling_status
    mark_stage_status(@company, 'company_details', @company.filling_status)

    render :show
  end

  def update
    authorize @company
    return render_address_validation_errors unless validate_addresses(company_params[:addresses_attributes])

    handle_signature_uploads if signature_params_present?
    company_update_params = prepare_company_update_params

    # Handle payroll config updates (including check_start_number)
    if company_update_params[:payroll_config_attributes]
      payroll_config = @company.payroll_config || @company.build_payroll_config
      payroll_config.assign_attributes(company_update_params[:payroll_config_attributes])
      company_update_params.delete(:payroll_config_attributes)
    end

    return handle_update_failure unless @company.update(company_update_params)

    payroll_config&.save!

    if @company.filling_status == 'complete'
      update_check_hq_company
      create_checkhq_signatory(@company.ext_api_id, @company.owned_by)
      update_payroll_in_checkhq
    end
    update_onboarding_stage(company_update_params)
    render :show
  end

  def submit_for_review
    authorize @company
    if @company.submit_for_review!
      render json: {
        status: 'success',
        message: 'Company submitted for review'
      }
    else
      @errors = @company.errors.full_messages
      render :error, status: :unprocessable_content
    end
  end

  def review_status
    authorize @company, :review_status?
    @status = @company&.review_status_info
    render :review_status
  end

  def timeline
    authorize @company

    # Define tasks with order, titles, and descriptions
    task_definitions = [
      {
        key: 'company_details',
        title: 'Complete Company Details',
        description: 'Ensure all essential tax, payroll, and company information is complete and up to date.',
        should_require_review: false
      },
      {
        key: 'bank_config',
        title: 'Link Bank Account',
        description: "Provide your production bank account info. We'll use this account to debit for wages, taxes, union assessments, and your Greenroom fee.",
        should_require_review: false
      },
      {
        key: 'signature_setup',
        title: 'Configure Check Signatures',
        description: 'Upload an image of your signature(s), or verify the first and last name of an authorized company signatory for checks that are printed and mailed by Greenroom.',
        should_require_review: false
      },
      {
        key: 'union_config',
        title: 'Set Up Unions',
        description: 'Onboard the theatrical unions that affiliate with your production.',
        should_require_review: false
      },
      {
        key: 'tax_parameters',
        title: 'Review Tax Parameters',
        description: "Add tax parameters for your production. We'll use these to calculate your payroll taxes.",
        should_require_review: false
      },

      {
        key: 'cost_codes',
        title: 'Customize Your Chart of Accounts',
        description: 'Coding payroll has never been easier! Upload your custom chart of accounts as a CSV file (template provided)',
        should_require_review: true
      },
      {
        key: 'invite_admins',
        title: 'Invite Other Payroll Admins',
        description: 'Greenroom recommends adding additional company admins for the production.',
        should_require_review: true
      },
      {
        key: 'onboard_people',
        title: 'Onboard People and Organizations',
        description: 'Add payees to your team. Onboard manually or invite payees to complete onboarding themselves.',
        should_require_review: true
      }

    ]

    # Filter out invite_admins for Single Member LLC
    task_definitions = task_definitions.reject { |task| task[:key] == 'invite_admins' } if @company.company_type == 'Single-member LLC/Sole Proprietor'

    task_definitions = task_definitions.reject { |task| task[:key] == 'cost_codes' } if @company.has_class_codes == false

    stages = @company.onboarding_stages.where(stage_key: task_definitions.pluck(:key))

    @timeline_steps = task_definitions.map do |task_def|
      stage = stages.find { |s| s.stage_key == task_def[:key] }
      {
        title: task_def[:title],
        description: task_def[:description],
        should_require_review: task_def[:should_require_review],
        status: stage&.status || 'not_started',
        completed_at: stage&.completed_at,
        skipped_at: stage&.skipped_at,
        started_at: stage&.started_at
      }
    end
    @company.update!(onboarded: @company.timeline_onboarded?) if @company.timeline_onboarded?

    render :timeline
  end

  # amazonq-ignore-next-line CWE-22: suspended parameter validated with whitelist before use
  def update_activation
    authorize @company

    return head :bad_request unless params[:suspended].in?([true, false, 'true', 'false'])

    # amazonq-ignore-next-line CWE-22: suspended parameter validated with whitelist on line above
    suspended_value = !ActiveModel::Type::Boolean.new.cast(params[:suspended])
    @company.suspended = suspended_value

    if @company.save
      render json: {
        status: 'success',
        message: @company.suspended? ? 'Company deactivated successfully' : 'Company activated successfully',
        data: { active: !@company.suspended }
      }
    else
      render json: {
        status: 'error',
        message: 'Failed to update company status'
      }, status: :unprocessable_content
    end
  end

  def sync_status
    authorize @company

    return render_checkhq_error('Company not linked to CheckHQ') if @company.ext_api_id.blank?

    check_hq_service = CheckHqCompanyService.new
    result = check_hq_service.get_company(@company.ext_api_id)

    return render_checkhq_error('Failed to fetch company from CheckHQ', result[:details]) unless result[:success]

    company_data = result[:data]
    blocking_steps = company_data.dig('onboard', 'blocking_steps') || []

    # Update authorization flags based on blocking steps
    @company.update!(
      bank_authorized: blocking_steps.exclude?('bank_account'),
      filing_authorized: blocking_steps.exclude?('filing_authorization')
    )

    render json: {
      status: 'success',
      message: 'CheckHQ company status retrieved successfully',
      data: {
        checkhq_id: company_data['id'],
        onboard_status: company_data.dig('onboard', 'status'),
        blocking_steps: blocking_steps,
        has_blocking_steps: blocking_steps.any?,
        remaining_steps: company_data.dig('onboard', 'remaining_steps') || [],
        company_data: company_data
      }
    }
  end

  def validate_fein
    authorize Company

    fein = params[:fein]&.strip
    company_id = params[:company_id]&.to_i

    return render json: { valid: true } if fein.blank?

    existing_company = Company.where(fein: fein)
    existing_company = existing_company.where.not(id: company_id) if company_id.present?

    if existing_company.exists?
      render json: {
        valid: false,
        error: 'FEIN already exists in another company'
      }
    else
      render json: { valid: true }
    end
  end

  def resolve_union_transition
    authorize @company

    if @company.union_transition_status == 'complete' && @company.effective_start_date <= Date.current
      @company.complete_union_transition!
      render json: { status: 'success', message: 'Union transition completed' }
    else
      render json: { status: 'error', message: 'Union transition not ready for completion' }
    end
  end

  def sync_tax_parameters
    return if @company.ext_api_id.blank?

    check_hq_service = CheckHqCompanyService.new
    result = check_hq_service.get_company_tax_params(@company.ext_api_id)

    return unless result[:success]

    existing_ids = @company.company_tax_parameters.pluck(:ext_api_id)
    fein_field = result[:data]['results'].find { |a| a['name'] == 'federal_ein' }['id']

    fein_tax_param_data = {
      id: fein_field,
      value: @company.fein,
      applied_for: false
    }

    fein_result = check_hq_service.update_company_tax_params(@company.ext_api_id, [fein_tax_param_data])

    unless fein_result[:success]
      error_message = extract_fein_error(fein_result[:details])
      raise ValidationFailed, [error_message]
    end

    result[:data]['results'].each do |tax_param|
      next if existing_ids.include?(tax_param['id'])

      @company.company_tax_parameters.create!(
        ext_api_id: tax_param['id'],
        tax_param_details: tax_param,
        tax_param_value: tax_param['id'] == fein_field ? fein_tax_param_data.except(:id).to_json : {}
      )
    end
  end

  def create_checkhq_signatory(company_id, user_profile)
    company_member = @company.company_members.find_by(profile: user_profile)
    return if company_member&.ext_api_id.present?

    signatory_service = CheckHqSignatoryService.new
    signatory_data = {
      first_name: user_profile.first_name,
      last_name: user_profile.last_name,
      title: 'Owner',
      email: user_profile.email
    }
    result = signatory_service.create_signatory(company_id, signatory_data)
    company_member&.update_column(:ext_api_id, result['id'])
  rescue StandardError => e
    raise ValidationFailed, [e.message]
  end

  private

  def set_company
    id = validate_and_convert_id(:id)
    return unless id

    @company = Company.find(id)

    # Ensure non-super-admin users can only access their own companies
    raise ActiveRecord::RecordNotFound unless Current.user_profile&.super_admin? || @company.company_members.exists?(profile: Current.user_profile)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def company_params
    # rubocop:disable Rails/StrongParametersExpect
    permitted = params.require(:company).permit(
      :name, :code, :fein, :company_type, :company_sub_type, :phone, :signature_type, :production_end_date, :has_class_codes,
      addresses_attributes: %i[id address_type address_line_1 address_line_2 city state zip_code country active_from active_until _destroy],
      payroll_config_attributes: %i[check_start_number frequency period start_date calculation_mode check_delivery_preference]
    )

    # rubocop:enable Rails/StrongParametersExpect
    if permitted.key?(:company_type) && permitted[:company_type].present?
      valid_types = ['Limited Liability Company', 'Limited Partnership', 'Corporation',
                     'Single-member LLC/Sole Proprietor', 'Non-Profit']
      permitted[:company_type] = nil unless permitted[:company_type].in?(valid_types)
    end

    permitted
  end

  def role_params
    params.expect(role: [:id])
  end

  def generate_company_code(name)
    "#{name.upcase.gsub(/[^A-Z0-9]/, '').first(3)}-#{SecureRandom.hex(3).upcase}"
  end

  def create_company_member
    return unless role_params[:id].present? && role_params[:id].to_s.match?(/\A\d+\z/)

    @role = policy_scope(AccessRole).find_by(id: role_params[:id].to_i, role_type: %w[admin employee])
    return unless @role

    # authorize @role
    CompanyMember.create!(
      profile: Current.user_profile,
      company: @company,
      invited_at: Time.current,
      joined_at: 1.minute.from_now,
      access_role: @role,
      ext_api_id: @signatory_id
    )
  end

  def render_company_errors
    render json: { error: 'Failed to process company' }, status: :unprocessable_content
  end

  def extract_fein_error(details)
    return INVALID_FEIN_ERROR unless details.is_a?(Hash)

    input_errors = details.dig('error', 'input_errors')
    return INVALID_FEIN_ERROR unless input_errors.is_a?(Array)

    fein_error = input_errors.find { |error| error['message'] == 'Invalid Account Number' }

    fein_error ? INVALID_FEIN_ERROR : details.dig('error', 'message') || 'Tax parameters update failed'
  end

  def parse_date(date_string)
    return nil if date_string.blank?

    Date.strptime(date_string, '%Y-%m-%d')
  rescue ArgumentError
    nil
  end

  def sanitize_search_params(search_params)
    return {} unless search_params.is_a?(ActionController::Parameters)

    search_params.permit(:name_cont, :code_cont, :company_type_cont, :company_type_eq)
  end

  def apply_date_filters(companies)
    companies = companies.where(created_at: parse_date(params[:start_date])..) if params[:start_date].present?
    companies = companies.where(created_at: ..parse_date(params[:end_date]).end_of_day) if params[:end_date].present?
    companies
  end

  def apply_status_filter(companies)
    return companies.left_joins(:company_review) unless params[:status].present? && valid_status?(params[:status])

    sanitized_status = params[:status].to_s.strip
    companies.joins(:company_review).where(company_reviews: { status: sanitized_status })
  end

  def valid_status?(status)
    return false if status.blank?

    status.to_s.strip.in?(%w[draft submitted in_review approved changes_requested])
  end

  def signature_params_present?
    params[:company][:signature] || params[:company][:secondary_signature]
  end

  def prepare_company_update_params
    company_update_params = company_params.except(:signature, :secondary_signature)
    company_update_params[:company_sub_type] = nil if should_clear_company_sub_type?(company_update_params)
    company_update_params
  end

  def should_clear_company_sub_type?(params)
    params[:company_type] && params[:company_type] != 'Limited Liability Company'
  end

  def handle_update_failure
    @errors = @company.errors.full_messages
    render :error, status: :unprocessable_content
  end

  def update_check_hq_company
    check_hq_service = CheckHqCompanyService.new
    primary_address = @company.addresses.primary.first
    check_hq_params = {
      name: @company.name,
      company_type: @company.company_type,
      email: @company.owned_by.email,
      phone: @company.phone,
      address: primary_address&.attributes&.symbolize_keys
    }

    if @company.ext_api_id.blank?
      check_hq_result = check_hq_service.create_company(check_hq_params)
      if check_hq_result[:success]
        @company.update!(ext_api_id: check_hq_result[:data]['id'])
        CompanyWorkplaceService.assign_seeded_workplace(@company, @company.ext_api_id)
        IrsTaxFilingSeeder.seed_for_company(@company)
      else
        @errors = ["Check HQ company creation failed: #{check_hq_result[:error]}"]
        render :error, status: :unprocessable_content
        return
      end
    else
      check_hq_result = check_hq_service.update_company(@company.ext_api_id, check_hq_params)
      unless check_hq_result[:success]
        @errors = ["Check HQ company update failed: #{check_hq_result[:error]}"]
        render :error, status: :unprocessable_content
        return
      end
    end

    sync_tax_parameters if primary_address.present? && @company.fein.present?
  end

  def update_onboarding_stage(company_update_params)
    return if company_update_params.blank?

    mark_stage_status(@company, 'company_details', @company.filling_status)
  end

  def handle_signature_uploads
    if params[:company][:signature]
      # Remove existing primary signature
      @company.documents.company_signatures.where(document_type: 'primary_signature').destroy_all

      # Create new primary signature document
      doc = @company.documents.new(
        document_category: 'company_signature',
        document_type: 'primary_signature',
        uploaded_by: Current.user_profile
      )
      doc.file.attach(params[:company][:signature])
      doc.save!
    end

    return unless params[:company][:secondary_signature]

    # Remove existing secondary signature
    @company.documents.company_signatures.where(document_type: 'secondary_signature').destroy_all

    # Create new secondary signature document
    doc = @company.documents.new(
      document_category: 'company_signature',
      document_type: 'secondary_signature',
      uploaded_by: Current.user_profile
    )
    doc.file.attach(params[:company][:secondary_signature])
    doc.save!
  end

  def update_payroll_in_checkhq
    payroll_config = @company.payroll_config
    return unless payroll_config&.frequency.present? && payroll_config&.start_date.present?

    check_hq_service = CheckHqCompanyService.new

    # Update company with payroll params
    company_params = {
      pay_frequency: payroll_config.frequency,
      start_date: payroll_config.start_date
    }
    company_result = check_hq_service.update_company(@company.ext_api_id, company_params)

    unless company_result[:success]
      @errors = ["Check HQ company update failed: #{company_result[:error]}"]
      render :error, status: :unprocessable_content
      return
    end

    # Create or update pay schedule
    calculated_params = PayrollCalculator.calculate(payroll_config.start_date, payroll_config.frequency)

    pay_schedule_params = {
      company: @company.ext_api_id,
      name: "#{payroll_config.frequency.capitalize} Pay Schedule",
      pay_frequency: payroll_config.frequency,
      first_payday: calculated_params[:first_payday],
      first_period_end: calculated_params[:first_period_end]
    }

    schedule_result = if payroll_config.ext_api_id.present?
                        check_hq_service.update_pay_schedule(payroll_config.ext_api_id, pay_schedule_params)
                      else
                        result = check_hq_service.create_pay_schedule(pay_schedule_params)
                        payroll_config.update_column(:ext_api_id, result[:data]['id']) if result[:success]
                        result
                      end

    return if schedule_result[:success]

    @errors = ["Check HQ pay schedule operation failed: #{schedule_result[:error]}"]
    render :error, status: :unprocessable_content
  end

  def render_checkhq_error(message, details = nil)
    render json: {
      status: 'error',
      message: message,
      details: details
    }, status: :unprocessable_content
  end
end
