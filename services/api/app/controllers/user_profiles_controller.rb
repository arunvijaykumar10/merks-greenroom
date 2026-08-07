class UserProfilesController < ApplicationController
  include SecureParams
  include Pagy::Backend

  allow_unauthenticated_access only: %i[search_by_email]
  skip_after_action :verify_authorized, only: %i[search_by_email]
  skip_before_action :set_company_context, only: %i[me all_payees all_audit_logs]

  before_action :find_user, only: %i[show activate]
  before_action :authorize_user, only: %i[show activate]

  def index
    authorize UserProfile

    user_profiles = policy_scope(UserProfile)
    user_profiles = apply_search_filter(user_profiles) if params[:search].present?

    @pagy, @user_profiles = pagy(user_profiles, items: params[:limit] || 25, page: params[:page] || 1)
    render :index
  end

  def search_by_email
    query = params[:query] || params[:email]

    return render json: { status: 'error', message: 'Email parameter is required' }, status: :bad_request if query.blank?

    # Validate query length to prevent abuse
    return render json: { status: 'error', message: 'Query too long' }, status: :bad_request if query.length > 100

    # Check if this is just an existence check (exact match)
    if params[:email].present?
      user_exists = UserProfile.exists?(email: query)
      return render json: { status: 'success', exists: user_exists }
    end

    # Otherwise, perform typeahead search
    authorize UserProfile
    # amazonq-ignore-next-line CWE-89: Using sanitize_sql_like and parameterized query with ?
    sanitized_query = ActiveRecord::Base.sanitize_sql_like(query)
    # amazonq-ignore-next-line CWE-89: Parameterized query prevents SQL injection
    @user_profiles = UserProfile.where('email ILIKE ?', "%#{sanitized_query}%")
                                .where(active: true)
                                .limit(10)
                                .select(:id, :email, :first_name, :last_name)

    render json: {
      status: 'success',
      data: @user_profiles.map do |user|
        {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name
        }
      end
    }
  end

  def me
    @user = current_user
    authorize @user
    render :show
  end

  def show
    render :show
  rescue ActiveRecord::RecordNotFound
    render_not_found
  end

  def upsert
    subject = get_subject_from_auth_header(user_profile_params[:email])
    raise UnauthorizedError if subject.blank?

    @user = UserProfile.find_or_initialize_by(email: user_profile_params[:email])
    authorize @user

    @user.assign_attributes(permitted_user_attributes(@user, user_profile_params))
    @user.save!

    create_user_credential(@user, subject) if @user.new_record?

    render :show
  rescue ActiveRecord::RecordInvalid => e
    render_unprocessable(@user&.errors&.full_messages || [e.message])
  end

  def create
    upsert
  end

  def update
    id = validate_and_convert_id(:id)
    return unless id

    @user = UserProfile.find(id)
    authorize @user, :update?

    @user.update!(user_profile_params)
    update_company_role(@user, params[:role_id]) if params[:role_id].present?
    load_last_company_access(@user)
    render :show
  rescue ActiveRecord::RecordNotFound
    head :not_found
  rescue ActiveRecord::RecordInvalid => e
    Rails.logger.error "User update failed: #{sanitize_for_log(e.message)}"
    render json: { error: 'Failed to update user' }, status: :unprocessable_content
  end

  def activate
    if @user.update(active: true)
      render :show
    else
      render_unprocessable(@user.errors.full_messages)
    end
  rescue ActiveRecord::RecordNotFound
    render_not_found
  end

  def all_payees
    authorize current_user, :all_payees?
    user_company_ids = Company.admin_accessible_by(current_user).where(suspended: false).ids
    @payees = Payee.joins(
      "LEFT JOIN company_members ON payees.payable_id = company_members.id AND payees.payable_type = 'CompanyMember'
       LEFT JOIN external_company_members ON payees.payable_id = external_company_members.id AND payees.payable_type = 'ExternalCompanyMember'
       LEFT JOIN companies ON company_members.company_id = companies.id OR external_company_members.company_id = companies.id"
    ).where('companies.id IN (?) AND companies.suspended = false', user_company_ids)
    render json: { status: 'success', data: @payees }
  end

  def all_audit_logs
    authorize current_user, :all_payees?
    user_company_ids = Company.admin_accessible_by(current_user).ids
    @audit_logs = AuditLog.where(
      "(entity_type = 'Company' AND entity_id IN (?)) OR
       (entity_type = 'CompanyReview' AND entity_id IN (SELECT id FROM company_reviews WHERE company_id IN (?))) OR
       (entity_type = 'Payee' AND entity_id IN (
         SELECT payees.id FROM payees
         LEFT JOIN company_members ON payees.payable_id = company_members.id AND payees.payable_type = 'CompanyMember'
         LEFT JOIN external_company_members ON payees.payable_id = external_company_members.id AND payees.payable_type = 'ExternalCompanyMember'
         WHERE company_members.company_id IN (?) OR external_company_members.company_id IN (?)
       ))",
      user_company_ids, user_company_ids, user_company_ids, user_company_ids
    ).order(created_at: :desc).limit(10)

    logs_with_messages = @audit_logs.map do |log|
      log.as_json.merge(activity_message: log.activity_message)
    end

    render json: { status: 'success', data: logs_with_messages }
  end

  def all_payroll_runs
    authorize current_user, :all_payroll_runs?
    companies_with_pending = Company.joins(:payroll_runs)
                                    .where(payroll_runs: { status: 'pending' })
                                    .group('companies.id, companies.name')
                                    .select('companies.id, companies.name, COUNT(payroll_runs.id) as pending_payrolls_count')

    render json: {
      companies: companies_with_pending.map do |company|
        {
          id: company.id,
          name: company.name,
          pending_payrolls_count: company.pending_payrolls_count
        }
      end
    }
  end

  private

  def apply_search_filter(user_profiles)
    return user_profiles if params[:search].blank?

    sanitized_search = ActiveRecord::Base.sanitize_sql_like(params[:search].strip)
    search_term = "%#{sanitized_search}%"

    user_profiles.where(
      "CONCAT(first_name, ' ', last_name) ILIKE ? OR email ILIKE ?",
      search_term, search_term
    )
  end

  def find_user
    return unless validate_numeric_id(:id)

    # amazonq-ignore-next-line CWE-22: params[:id] validated by validate_numeric_id before use
    @user = policy_scope(UserProfile).find(params[:id])
  end

  def authorize_user
    authorize @user
  end

  def load_last_company_access(user)
    # Try to get company member for current company first
    if Current.company
      @last_company_access = user.company_members
                                 .where(company: Current.company)
                                 .includes(:company, :access_role)
                                 .first
    end

    # If no current company or no membership found, get most recent membership with access role
    unless @last_company_access&.access_role
      @last_company_access = user.company_members
                                 .joins(:access_role)
                                 .order(updated_at: :desc)
                                 .includes(:company, :access_role)
                                 .first
    end

    # If still no access role found, get any company membership
    @last_company_access ||= user.company_members
                                 .order(updated_at: :desc)
                                 .includes(:company, :access_role)
                                 .first

    @role = @last_company_access&.access_role
    @company = @last_company_access&.company
  end

  def update_company_role(user, role_id)
    company_member = user.company_members.first
    company_member&.update!(access_role_id: role_id)
  end

  def create_user_credential(user, subject)
    UserCredential.create!(user_profile: user, subject: subject)
  end

  def permitted_user_attributes(user, params)
    policy(user).permitted_attributes.index_with { |attr| params[attr] }
  end

  def render_not_found
    render json: { status: 'error', message: 'User not found' }, status: :not_found
  end

  def render_unprocessable(errors)
    @errors = errors
    render :error, status: :unprocessable_content
  end

  def get_subject_from_auth_header(email)
    Rails.application.config.cognito.get_sub_by_email(email)
  end

  def user_profile_params
    params.expect(
      user_profile: %i[first_name last_name phone_no email
                       super_admin legal_status active dob]
    )
  end
end
