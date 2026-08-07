class UserRegistrationsController < ApplicationController
  include StageManageable

  allow_unauthenticated_access only: [:register]
  skip_before_action :set_company_context, only: [:register]
  skip_after_action :verify_authorized, only: [:register]
  skip_after_action :verify_policy_scoped, only: [:register]
  skip_around_action :wrap_in_transaction, only: [:register]

  def register
    subject = validate_and_get_subject
    @user_profile = create_user_profile(subject)
    @tenant = find_or_create_tenant
    @company = create_local_company
    setup_company_services
    create_notifications_and_logs
    create_company_member
    send_welcome_email
    create_check_hq_company

    render :register, status: :created
  rescue ActiveRecord::RecordInvalid => e
    handle_validation_errors(e)
  end

  private

  def validate_and_get_subject
    subject = get_subject_from_auth_header(user_profile_params[:email])
    raise UnauthorizedError if subject.blank?

    subject
  end

  def create_user_profile(subject)
    existing_user = UserProfile.find_by(email: user_profile_params[:email])
    raise ValidationFailed, ['User already exists'] if existing_user

    user_profile = UserProfile.create!(user_profile_params)
    UserCredential.create!(user_profile: user_profile, subject: subject)
    user_profile
  end

  def find_or_create_tenant
    Tenant.find_or_create_by(name: 'Trackc') do |tenant|
      tenant.code = 'trackc'
      tenant.user_profile = @user_profile
    end
  end

  def create_local_company
    company = Company.create!(
      name: company_params[:name],
      code: generate_company_code(company_params[:name]),
      company_type: company_params[:company_type],
      company_sub_type: company_params[:company_sub_type],
      fein: company_params[:fein],
      owned_by: @user_profile,
      tenant: @tenant
    )

    # Mark company_details stage based on filling_status
    mark_stage_status(company, 'company_details', company.filling_status)

    company
  end

  def setup_company_services
    log_company_access(@user_profile, @company, 'create')
  end

  def create_notifications_and_logs
    NotificationBroadcastService.broadcast_to_super_admin(
      message: "New company #{ERB::Util.html_escape(@company.name)} has been created",
      payload: build_notification_payload
    )

    AuditLogService.create_log(
      entity_type: 'Company',
      entity_id: @company.id,
      action: :created,
      changed_by: @user_profile.id,
      change_details: build_audit_details
    )
  end

  def create_company_member
    @role = AccessRole.find_by(id: role_params[:id])
    @company_member = CompanyMember.create!(
      profile: @user_profile,
      company: @company,
      invited_at: Time.current,
      joined_at: 1.minute.from_now,
      access_role: @role
    )
  end

  def send_welcome_email
    Mailer.welcome_email(@user_profile, base_url: frontend_base_url).deliver_later
  end

  def handle_validation_errors(exception)
    @errors = collect_all_errors
    @errors << exception.message if @errors.empty?
    raise ValidationFailed, @errors
  end

  def collect_all_errors
    errors = []
    errors.concat(@user_profile.errors.full_messages) if @user_profile&.errors&.any?
    errors.concat(@company.errors.full_messages) if @company&.errors&.any?
    errors.concat(@company_member.errors.full_messages) if @company_member&.errors&.any?
    errors.concat(@tenant.errors.full_messages) if @tenant&.errors&.any?
    errors.concat(@user_credential.errors.full_messages) if @user_credential&.errors&.any?
    errors
  end

  def build_notification_payload
    {
      type: 'company_created',
      status: 'created',
      company_id: @company.id,
      id: SecureRandom.uuid,
      company_name: @company.name,
      submitted_by: @user_profile.full_name,
      submitted_at: Time.current
    }
  end

  def build_audit_details
    {
      company_name: @company.name,
      company_code: @company.code,
      company_type: @company.company_type,
      created_by: @user_profile.full_name
    }
  end

  def get_subject_from_auth_header(email)
    Rails.application.config.cognito.get_sub_by_email(email)
  end

  def user_profile_params
    params.expect(
      user_profile: %i[first_name
                       last_name
                       email
                       active]
    )
  end

  def company_params
    params.expect(
      company: %i[name
                  company_type
                  company_sub_type
                  fein]
    )
  end

  def role_params
    params.expect(role: [:id])
  end

  def generate_company_code(name)
    "#{name.parameterize.upcase}-#{SecureRandom.alphanumeric(6)}"
  end

  def generate_account_code(name)
    "ACC-#{name.parameterize.upcase}-#{SecureRandom.alphanumeric(6)}"
  end

  def create_check_hq_company
    check_hq_service = CheckHqCompanyService.new
    check_hq_params = {
      name: @company.name,
      company_type: @company.company_type,
      email: @company.owned_by.email
    }

    check_hq_result = check_hq_service.create_company(check_hq_params)
    if check_hq_result[:success]
      @company.update!(ext_api_id: check_hq_result[:data]['id'])
      CompanyWorkplaceService.assign_seeded_workplace(@company, @company.ext_api_id)
      IrsTaxFilingSeeder.seed_for_company(@company)
    else
      @errors = ["Check HQ company creation failed: #{check_hq_result[:error]}"]
      render :error, status: :unprocessable_content
      nil
    end
  end
end
