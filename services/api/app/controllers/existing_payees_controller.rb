class ExistingPayeesController < ApplicationController
  include SecureParams

  NO_COMPANY_CONTEXT_MESSAGE = 'No company context'.freeze

  before_action :authorize_access
  after_action :verify_policy_scoped, except: %i[index existing_representatives fetch_profile email_lists]

  def index
    return render json: { status: 'error', message: NO_COMPANY_CONTEXT_MESSAGE }, status: :bad_request unless Current.company

    # Get user profiles using policy scope
    scope = ExistingPayeePolicy::Scope.new(current_user, UserProfile)
    user_profiles_data = scope.resolve_user_profiles
                              .select(:id, :email, :first_name, :last_name, :phone_no)
                              .map do |profile|
                                {
                                  id: profile.id,
                                  email: profile.email,
                                  first_name: profile.first_name,
                                  last_name: profile.last_name,
                                  phone_no: profile.phone_no,
                                  is_user: true
                                }
    end
    # Get business profiles using policy scope
    business_scope = ExistingPayeePolicy::Scope.new(current_user, BusinessProfile)
    business_profiles_data = business_scope.resolve_business_profiles
                                           .includes(external_company_members: :payees)
                                           .map do |profile|
                                             payee_id = profile.external_company_members.flat_map(&:payees).first&.id
                                             {
                                               id: profile.id,
                                               email: profile.email,
                                               company_name: profile.company_name,
                                               fein: profile.fein,
                                               payee_id: payee_id,
                                               is_user: false
                                             }
    end

    render json: {
      status: 'success',
      data: business_profiles_data + user_profiles_data
    }
  end

  def existing_representatives
    return render json: { status: 'error', message: NO_COMPANY_CONTEXT_MESSAGE }, status: :bad_request unless Current.company

    # Get user profiles for representatives
    scope = ExistingPayeePolicy::Scope.new(current_user, UserProfile)
    user_profiles_data = scope.resolve_representative_user_profiles
                              .select(:id, :email, :first_name, :last_name, :phone_no)
                              .map do |profile|
                                {
                                  id: profile.id,
                                  email: profile.email,
                                  first_name: profile.first_name,
                                  last_name: profile.last_name,
                                  phone_no: profile.phone_no,
                                  is_user: true
                                }
    end

    # Get business profiles for representatives
    business_scope = ExistingPayeePolicy::Scope.new(current_user, BusinessProfile)
    business_profiles_data = business_scope.resolve_representative_business_profiles
                                           .includes(external_company_members: :payees)
                                           .map do |profile|
                                             payee_id = profile.external_company_members.flat_map(&:payees).first&.id
                                             {
                                               id: profile.id,
                                               email: profile.email,
                                               company_name: profile.company_name,
                                               fein: profile.fein,
                                               payee_id: payee_id,
                                               is_user: false
                                             }
    end

    render json: {
      status: 'success',
      data: business_profiles_data + user_profiles_data
    }
  end

  def fetch_profile
    return render json: { status: 'error', message: NO_COMPANY_CONTEXT_MESSAGE }, status: :bad_request unless Current.company
    return render json: { status: 'error', message: 'Missing required parameters' }, status: :bad_request unless params[:id] && params.key?(:is_user)

    scope = ExistingPayeePolicy::Scope.new(current_user, UserProfile)
    profile_params = fetch_profile_params
    id = profile_params[:id]
    is_user = profile_params[:is_user]

    if is_user
      profile = scope.resolve_user_profile(id)
      return render json: { status: 'error', message: 'Profile not found or not allowed' }, status: :not_found unless profile

      address = profile.addresses.find_by(address_type: 'primary')
      render json: {
        status: 'success',
        data: {
          id: profile.id,
          email: profile.email,
          first_name: profile.first_name,
          last_name: profile.last_name,
          phone_no: profile.phone_no,
          dob: profile.dob,
          gender: profile.gender,
          ssn: profile.ssn,
          address: address&.slice(:id, :address_type, :address_line_1, :address_line_2, :city, :state, :zip_code, :country, :active_from, :active_until),
          is_user: true
        }
      }
    else
      profile = scope.resolve_business_profile(id)
      return render json: { status: 'error', message: 'Profile not found or not allowed' }, status: :not_found unless profile

      address = profile.addresses.find_by(address_type: 'primary')
      render json: {
        status: 'success',
        data: {
          id: profile.id,
          email: profile.email,
          company_name: profile.company_name,
          fein: profile.fein,
          address: address&.slice(:id, :address_type, :address_line_1, :address_line_2, :city, :state, :zip_code, :country, :active_from, :active_until),
          primary_contact: profile.primary_contact&.slice(:first_name, :last_name, :email),
          is_user: false
        }
      }
    end
  end

  def update
    business_profile = BusinessProfile.find(params[:id])

    if business_profile.update(business_profile_params)
      render json: {
        status: 'success',
        data: {
          id: business_profile.id,
          email: business_profile.email,
          company_name: business_profile.company_name,
          fein: business_profile.fein
        }
      }
    else
      render json: {
        status: 'error',
        message: business_profile.errors.full_messages.join(', ')
      }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Business profile not found' }, status: :not_found
  end

  def email_lists
    return render json: { status: 'error', message: NO_COMPANY_CONTEXT_MESSAGE }, status: :bad_request unless Current.company

    scope = ExistingPayeePolicy::Scope.new(current_user, UserProfile)

    render json: {
      status: 'success',
      data: {
        admins: scope.send(:get_admin_emails),
        super_admins: UserProfile.where(super_admin: true).pluck(:email),
        current_company_payees: scope.send(:get_current_company_all_payee_emails),
        current_company_payees_exclude_reps: scope.send(:get_current_company_payee_emails_except_reps),
        current_company_primary_contact_mail: scope.send(:get_current_company_primary_contact_email)
      }
    }
  end

  private

  def authorize_access
    case action_name
    when 'index'
      authorize :existing_payee, :existing_payees?
    when 'existing_representatives'
      authorize :existing_payee, :existing_representatives?
    when 'fetch_profile'
      authorize :existing_payee, :fetch_profile?
    when 'email_lists'
      authorize :existing_payee, :existing_payees?
    when 'update'
      authorize :existing_payee, :update?
    else
      head :not_found
    end
  end

  def business_profile_params
    params.expect(business_profile: %i[company_name fein])
  end

  def fetch_profile_params
    params.permit(:id, :is_user).tap do |p|
      p[:is_user] = ActiveModel::Type::Boolean.new.cast(p[:is_user])
    end
  end
end
