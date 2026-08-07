class UserInvitationsController < ApplicationController
  include StageManageable

  def index
    return render json: { error: 'Company not found' }, status: :not_found unless current_company

    authorize current_company, :show?
    members = policy_scope(current_company.company_members)
    admin_members = members.joins(:access_role).where(access_roles: { role_type: 'admin' })
    total_invites_sent = admin_members.where(profile_id: members.pluck(:profile_id) - [current_company.owned_by_id]).count
    remaining_invites = [9 - total_invites_sent, 0].max

    render json: {
      members: members,
      total_invites_sent: total_invites_sent,
      remaining_invites: remaining_invites,
      invite_view: "#{total_invites_sent}/9"
    }
  rescue StandardError => e
    render json: { error: e.message }, status: :internal_server_error
  end

  def create
    authorize UserProfile, :create?

    service = InviteUserService.new(
      current_user: current_user,
      company: current_company,
      frontend_base_url: frontend_base_url
    )

    result = service.call(
      email: invitation_params[:email],
      access_role_id: invitation_params[:access_role_id],
      super_admin: invitation_params[:super_admin] || false,
      user_attributes: invitation_params.except(:email, :access_role_id, :super_admin)
    )

    if result.is_a?(Hash) && result[:error]
      render json: { error: result[:error] }, status: :unprocessable_content
    else
      # Mark invite_admins stage as completed when admin is successfully invited
      if invitation_params[:access_role_id].present?
        access_role = AccessRole.find_by(id: invitation_params[:access_role_id])
        if access_role&.role_type == 'admin'
          mark_stage_status(current_company, 'invite_admins', 'complete')
        end
      end

      render json: { user: result, message: 'User invited successfully' }
    end
  rescue ActionController::ParameterMissing => e
    render json: { error: e.message }, status: :unprocessable_content
  end

  def update
    authorize current_company, :update?

    stage = current_company.onboarding_stages.find_or_create_by(stage_key: 'invite_admins')

    if skip_params[:status] == 'skipped'
      stage.update!(status: 'skipped', skipped_at: Time.current, updated_by: current_user)
    else
      stage.update!(status: 'pending', skipped_at: nil, updated_by: current_user)
    end

    render json: { message: 'Status updated successfully' }
  rescue StandardError => e
    render json: { error: e.message }, status: :unprocessable_content
  end

  def skip
    authorize current_company, :update?

    stage = current_company.onboarding_stages.find_or_create_by(stage_key: 'invite_admins')
    stage.update!(status: 'skipped', skipped_at: Time.current, updated_by: current_user)

    render json: { message: 'Status updated successfully' }
  rescue StandardError => e
    render json: { error: e.message }, status: :unprocessable_content
  end

  private

  def invitation_params
    params.expect(invitation: %i[email access_role_id super_admin first_name last_name phone_no
                                 active])
  end

  def skip_params
    params.permit(:status)
  end

  def current_company
    Current.company
  end
end
