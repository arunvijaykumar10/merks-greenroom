class InviteUserService
  INVALID_EMAIL_FORMAT_ERROR = 'Invalid email format'.freeze

  def initialize(current_user:, company: nil, frontend_base_url: nil)
    @current_user = current_user
    @company = company
    @frontend_base_url = frontend_base_url
  end

  def call(email:, access_role_id: nil, super_admin: false, user_attributes: {})
    permission_error = validate_user_creation_permissions(access_role_id, super_admin)
    return { error: permission_error } if permission_error

    # Validate user_attributes to only allow expected keys
    allowed_attrs = user_attributes.slice(:first_name, :last_name, :phone_no, :active)

    ActiveRecord::Base.transaction do
      result = find_or_create_user(email, allowed_attrs.merge(super_admin: super_admin))

      if result[:error]
        result
      else
        user = result[:user] || result

        if access_role_id
          membership_result = create_company_membership(user, access_role_id)
          membership_result[:error] ? membership_result : { user: user }
        else
          { user: user }
        end
      end
    end
  rescue StandardError => e
    Rails.logger.error "InviteUserService failed: #{sanitize_for_log(e.message)}"
    { error: e.message }
  end

  private

  def validate_user_creation_permissions(access_role_id, super_admin)
    if @current_user.super_admin? && access_role_id.present?
      # Validate access_role_id to prevent path injection
      return 'Invalid access role ID format' unless /\A\d+\z/.match?(access_role_id.to_s)

      begin
        access_role = AccessRole.find(access_role_id)
        return 'Super admin cannot create admin users' if access_role.role_type == 'admin'
      rescue ActiveRecord::RecordNotFound
        return 'Access role not found'
      end
    end

    return 'Admin cannot create super admin users' if !@current_user.super_admin? && super_admin

    nil
  end

  def find_or_create_user(email, attributes)
    # Validate email format to prevent injection
    return { error: INVALID_EMAIL_FORMAT_ERROR } unless email&.match?(URI::MailTo::EMAIL_REGEXP)

    # Check if email exists in external company members for current company
    return { error: 'Email is already associated with Payee' } if @company && email_exists_in_external_members?(email)

    existing_user = UserProfile.find_by(email: email)
    cognito_user_exists = Rails.application.config.cognito.user_exists?(email)

    # New user: Not in Cognito and not in UserProfile
    if !existing_user && !cognito_user_exists
      user = create_user_profile(attributes.merge(email: email))
      { user: user, new_user: true }

    # Existing user in both Cognito and local DB
    elsif existing_user && cognito_user_exists
      send_invite_email(existing_user)
      { user: existing_user, existing_user: true }

    # Edge case: UserProfile exists but Cognito user missing
    elsif existing_user && !cognito_user_exists
      { error: 'User profile exists but no Cognito account found' }

    # Cognito user exists, but no local UserProfile
    elsif !existing_user && cognito_user_exists
      user = create_user_profile(attributes.merge(email: email), existing_cognito_user: true)
      send_invite_email(user)
      { user: user, existing_cognito_user: true }

    else
      { error: 'Unexpected user state' }
    end
  end

  def send_invite_email(user)
    return unless @company

    Mailer.invite_admin_email(user, @company, @current_user, base_url: @frontend_base_url).deliver_now
  end

  def create_user_profile(params, existing_cognito_user: false)
    # Validate email format to prevent injection
    raise ArgumentError, INVALID_EMAIL_FORMAT_ERROR unless params[:email]&.match?(URI::MailTo::EMAIL_REGEXP)

    user = UserProfile.create!(
      first_name: params[:first_name],
      last_name: params[:last_name],
      email: params[:email],
      phone_no: params[:phone_no],
      super_admin: params[:super_admin] || false,
      active: params[:active] || true
    )

    subject =
      if existing_cognito_user
        # amazonq-ignore-next-line CWE-22: Email validated with URI::MailTo::EMAIL_REGEXP above, no file operations
        Rails.application.config.cognito.get_sub_by_email(params[:email])
      else
        create_cognito_user(params).tap do |sub|
          raise StandardError, 'Failed to create Cognito user' if sub.blank?
        end
      end

    UserCredential.create!(user_profile: user, subject: subject)
    user
  end

  def create_company_membership(user, access_role_id)
    return { error: 'Company required for role assignment' } unless @company
    return { error: 'Invalid access role ID format' } unless access_role_id.to_s.match?(/\A\d+\z/)

    existing_membership = CompanyMember.find_by(profile: user, company: @company)
    return { error: 'User is already a member of this company' } if existing_membership

    CompanyMember.create!(
      profile: user,
      company: @company,
      access_role_id: access_role_id.to_i
    )

    { success: true }
  end

  def create_cognito_user(params)
    raise ArgumentError, INVALID_EMAIL_FORMAT_ERROR unless params[:email]&.match?(URI::MailTo::EMAIL_REGEXP)

    cognito_attributes = {
      email: params[:email],
      given_name: params[:first_name],
      family_name: params[:last_name]
    }
    # amazonq-ignore-next-line CWE-22: Email validated with URI::MailTo::EMAIL_REGEXP above, AWS API call not file operation
    cognito_response = Rails.application.config.cognito.invite_user(params[:email], cognito_attributes)
    cognito_response.user.attributes.find { |attr| attr.name == 'sub' }&.value
  rescue StandardError => e
    # amazonq-ignore-next-line CWE-79: Backend logging with sanitized values, not frontend HTML rendering
    Rails.logger.error "Cognito invite_user failed for #{sanitize_for_log(params[:email])}: #{sanitize_for_log(e.message)}"
    nil
  end

  def email_exists_in_external_members?(email)
    return false unless email&.match?(URI::MailTo::EMAIL_REGEXP)

    # Optimized query: combine both email checks in single query
    @company.external_company_members
            .left_joins(:user_profile, :business_profile)
            .exists?(['user_profiles.email = ? OR business_profiles.email = ?', email, email])
  end

  def sanitize_for_log(input)
    ERB::Util.html_escape(input.to_s.gsub(/[\r\n]/, ' ').strip)
  end
end
