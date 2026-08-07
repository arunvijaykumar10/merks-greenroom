class SessionsController < ApplicationController
  allow_unauthenticated_access only: %i[new create]
  rate_limit to: 10, within: 3.minutes, only: :create, with: lambda {
    render json: { status: 'error', message: 'Too many login attempts. Try again later.' }, status: :too_many_requests
  }
  skip_before_action :set_company_context, only: %i[create list_companies set_company]
  skip_after_action :verify_authorized
  skip_after_action :verify_policy_scoped

  def new
    render :new
  end

  def create
    user_profile = UserProfile.active.find_by(email: params[:email])
    if user_profile && authenticate_with_cognito(params[:email])
      session[:user_profile_id] = user_profile.id
      Current.user_profile = user_profile

      if user_profile.super_admin?
        handle_super_admin_login
      elsif user_profile.admin?
        handle_admin_login(user_profile)
      else
        handle_employee_login(user_profile)
      end
    else
      render_unauthorized('Invalid email or password.')
    end
  end

  def list_companies
    @companies = accessible_companies_for(Current.user_profile)
    render json: @companies
  end

  def set_company
    companies = accessible_companies_for(Current.user_profile)
    @company = companies.find_by(id: params[:company_id])

    if @company
      # Generate app token with company context
      app_token = JwtService.encode({
                                      user_id: Current.user_profile.id,
                                      company_id: @company.id,
                                      email: Current.user_profile.email
                                    })

      log_company_access(Current.user_profile, @company, 'switch_company')

      render json: {
        status: 'success',
        app_token: app_token,
        company: { id: @company.id, name: @company.name }
      }
    else
      render json: {
        status: 'error',
        message: 'Invalid company selection or you do not have access.'
      }, status: :unprocessable_content
    end
  end

  def current_company
    render json: Current.company
  end

  def destroy
    log_company_access(Current.user_profile, Current.company, 'logout') if Current.user_profile && Current.company
    session.clear
    Current.user_profile = nil
    Current.company = nil
    render :destroy
  end

  private

  def authenticate_with_cognito(email)
    return false if email.blank?

    begin
      # Check if user exists in Cognito by getting their sub
      sub = Rails.application.config.cognito.get_sub_by_email(email)
      sub.present?
    rescue StandardError => e
      Rails.logger.error "Cognito authentication failed: #{e.message}"
      false
    end
  end

  def dashboard_path
    '/dashboard'
  end

  def accessible_companies_for(user_profile)
    if user_profile.super_admin?
      Company.kept
    else
      Company.admin_accessible_by(user_profile)
    end
  end

  def handle_super_admin_login
    @redirect_path = dashboard_path
    render :create
  end

  def handle_admin_login(user_profile)
    companies = user_profile.companies.kept
    if companies.one?
      select_company_and_redirect(user_profile, companies.first)
    elsif companies.any?
      render json: {
        status: 'success',
        message: 'Multiple companies found',
        companies: companies.map { |c| { id: c.id, name: c.name } },
        requires_company_selection: true
      }
    else
      render_unauthorized('You are not assigned to any active companies.')
    end
  end

  def handle_employee_login(user_profile)
    company_member = CompanyMember.find_by(profile: user_profile)
    if company_member&.company&.kept?
      select_company_and_redirect(user_profile, company_member.company)
    else
      render_unauthorized('You are not associated with any active company.')
    end
  end

  def select_company_and_redirect(user_profile, company)
    session[:current_company_id] = company.id
    Current.company = company
    log_company_access(user_profile, company, 'login')
    @redirect_path = dashboard_path
    render :create
  end

  def render_unauthorized(message)
    @error_message = message
    render :error, status: :unauthorized
  end

  def render_unprocessable(message)
    @error_message = message
    render :error, status: :unprocessable_content
  end
end
