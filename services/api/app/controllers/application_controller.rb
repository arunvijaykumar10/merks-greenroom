class ApplicationController < ActionController::Base
  include Authentication
  include Pundit::Authorization
  include LogSanitization

  SANITIZE_CONTROLLER_REGEX = /[^a-z_]/

  # Use null_session for CSRF protection (JWT auth + session-based company context)
  # amazonq-ignore-next-line CWE-352: null_session is correct for API with JWT auth - recommended Rails pattern
  protect_from_forgery with: :null_session

  around_action :wrap_in_transaction, except: %i[index show]

  before_action :set_company_context, unless: :skip_company_context_for_super_admin?
  before_action :force_json
  helper_method :current_user, :current_company

  rescue_from UnauthorizedError, with: :handle_unauthorized_error
  rescue_from ActiveRecord::RecordInvalid, with: :record_invalid
  rescue_from ValidationFailed, with: :handle_validation_failed
  rescue_from Pundit::NotAuthorizedError, with: :user_not_authorized
  rescue_from ActiveRecord::RecordNotFound, with: :handle_record_not_found
  rescue_from ActionController::BadRequest, with: :handle_bad_request

  # Pundit-specific callbacks
  after_action :verify_authorized, unless: :skip_pundit?
  after_action :verify_policy_scoped, only: :index, unless: :skip_pundit?

  protected

  def frontend_base_url
    origin = request.headers['Origin']
    return origin if origin.present?

    referer = request.referer
    return nil unless referer

    parts = referer.split('/')
    parts.first(3).join('/')
  end

  def parse_subject_from_auth_header
    token = request.headers['Authorization']&.split&.last
    raise UnauthorizedError if token.blank?

    decoded_token = Rails.application.config.cognito.decode_token(token)
    raise UnauthorizedError if decoded_token.blank?

    decoded_token[0]['sub']
  end

  # Pundit helper: provides Current.user_profile to views.
  def current_user
    Current.user_profile
  end

  # Pundit helper: provides Current.company to views.
  def current_company
    Current.company
  end

  private

  def set_current_attributes
    Current.company = current_company
    Current.user_profile = current_user
    Current.request_id = request.__id__
    Current.user_agent = request.user_agent
    Current.ip_address = request.ip
  end

  def handle_unauthorized_error
    head :unauthorized
  end

  def record_invalid(exception)
    render json: {
      status: 'error',
      message: 'Operation failed',
      errors: [exception.message]
    }, status: :unprocessable_content
  end

  def handle_validation_failed(exception)
    render json: {
      status: 'error',
      message: 'Operation failed',
      errors: exception.errors
    }, status: :unprocessable_content
  end

  def wrap_in_transaction(&)
    ActiveRecord::Base.transaction(&)
  end

  def force_json
    request.format = :json
  end

  def user_not_authorized
    render json: {
      status: 'error',
      message: 'You are not authorized to perform this action'
    }, status: :forbidden
  end

  def handle_record_not_found
    render json: {
      status: 'error',
      message: 'Resource not found'
    }, status: :not_found
  end

  def handle_bad_request(exception)
    render json: {
      status: 'error',
      message: exception.message
    }, status: :bad_request
  end

  # Pundit's default method to get the user object for policy decisions.
  # We alias it to our `Current.user_profile`.
  def pundit_user
    Current.user_profile
  end

  def set_company_context
    return if skip_company_context? # Skip for super admins on certain controllers
    return unless Current.user_profile # Only proceed if a user is logged in
    return if Current.company # If company is already set

    # Try JWT token first (new approach)
    app_token = request.headers['X-App-Token']
    if app_token.present?
      payload = JwtService.decode(app_token)
      if payload && payload['company_id']
        company = Current.user_profile.companies.find_by(id: payload['company_id'])
        if company
          Current.company = company
          return
        end
      end
    end

    # Fallback to session (backward compatibility)
    company_id_from_session = session[:current_company_id]
    if company_id_from_session.present?
      company = Current.user_profile.companies.find_by(id: company_id_from_session)
      if company
        Current.company = company
      else
        session.delete(:current_company_id)
        handle_no_company_selected
      end
    else
      handle_no_company_selected
    end
  end

  def handle_no_company_selected
    user_companies = Current.user_profile.companies

    case user_companies.count
    when 0
      if request.format.json?
        render json: {
          status: 'error',
          message: 'Please complete your company setup.'
        }, status: :unprocessable_content
      else
        redirect_to register_path, alert: I18n.t('company.setup_required')
      end
      nil
    when 1
      set_current_company(user_companies.first)
    else
      handle_multiple_companies(user_companies)
    end
  end

  def set_current_company(company)
    session[:current_company_id] = company.id
    Current.company = company
    log_company_access(Current.user_profile, company, 'login')
  end

  def handle_multiple_companies(user_companies)
    last_accessed = CompanyAccessLog
                    .joins(:company)
                    .where(user_profile: Current.user_profile, company: user_companies)
                    .order(updated_at: :desc)
                    .first&.company

    if last_accessed
      set_current_company(last_accessed)
    elsif !should_skip_company_selection?
      # For API requests, return JSON error instead of redirect
      if request.format.json?
        render json: {
          status: 'error',
          message: 'Please select a company to proceed',
          companies: user_companies.map { |c| { id: c.id, name: c.name } }
        }, status: :unprocessable_content
      else
        redirect_to select_company_path, alert: I18n.t('company.selection_required')
      end
      nil
    end
  end

  def should_skip_company_selection?
    controller_name = params[:controller].to_s.gsub(SANITIZE_CONTROLLER_REGEX, '')
    action_name = params[:action].to_s.gsub(SANITIZE_CONTROLLER_REGEX, '')
    controller_name == 'sessions' && %w[select_company_form set_company].include?(action_name)
  end

  # Clears the company context from session and Current, then redirects.
  def clear_company_session_and_redirect(message, redirect_path)
    session.delete(:current_company_id)
    Current.company = nil # Clear the global current company

    # For API requests, return JSON error instead of redirect
    if request.format.json?
      render json: {
        status: 'error',
        message: message
      }, status: :unprocessable_content
    else
      redirect_to redirect_path, alert: message
    end
    nil
  end

  # Logs company access events.
  def log_company_access(user_profile, company, action_type)
    return unless user_profile && company

    # Map action types to valid values
    valid_action_type = case action_type
                        when 'switch', 'create' then 'switch_company'
                        else action_type
                        end

    CompanyAccessLog.create!(user_profile: user_profile, company: company, action_type: valid_action_type)
  rescue ActiveRecord::RecordInvalid => e
    user_id = sanitize_for_log(user_profile.id.to_s)
    company_id = sanitize_for_log(company.id.to_s)
    error_msg = sanitize_for_log(e.message)
    Rails.logger.error "Failed to log company access for UserProfile #{user_id}, Company #{company_id}: #{error_msg}"
  end

  # Provides additional context to Pundit policies.
  # This allows policies to access both the user and the currently selected company.
  def pundit_context
    { user_profile: Current.user_profile, company: Current.company }
  end

  def skip_pundit?
    controller = params[:controller].to_s.gsub(SANITIZE_CONTROLLER_REGEX, '')
    controller =~ /(^(rails_)?admin)|(^pages$)/ ||
      %w[sessions user_registrations access_roles].include?(controller)
  end

  def skip_company_context?
    controller = params[:controller].to_s.gsub(SANITIZE_CONTROLLER_REGEX, '')
    (%w[company_reviews companies].include?(controller) && Current.user_profile&.super_admin?) ||
      %w[notifications notification_preferences].include?(controller)
  end

  def skip_company_context_for_super_admin?
    Current.user_profile&.super_admin?
  end
end
