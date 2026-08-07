class CompanyMembersController < ApplicationController
  include SecureParams

  def company_admin
    id = validate_and_convert_id(:company_id)
    return unless id

    company = policy_scope(Company).find(id)
    authorize CompanyMember
    @members = company.company_members.joins(:access_role).where(access_roles: { role_type: 'admin' })
    render :company_admin
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def activate
    id = validate_and_convert_id(:id)
    return unless id

    member = CompanyMember.find(id)
    authorize member
    member.update!(active: true)
    render json: { message: 'Member activated' }
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def deactivate
    id = validate_and_convert_id(:id)
    return unless id

    member = CompanyMember.find(id)
    authorize member

    if member.profile == current_user
      return render json: { error: 'Cannot deactivate yourself' },
                    status: :unprocessable_content
    end

    active_admin_count = member.company.company_members.joins(:access_role).where(active: true,
                                                                                  access_roles: { role_type: 'admin' }).count
    if member.access_role.role_type == 'admin' && active_admin_count <= 1
      return render json: { error: 'Cannot deactivate last admin' },
                    status: :unprocessable_content
    end

    member.update!(active: false)
    render json: { message: 'Member deactivated' }
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def update
    id = validate_and_convert_id(:id)
    return unless id

    member = CompanyMember.find(id)
    authorize member

    member.access_role_id = company_member_params[:access_role_id] if company_member_params[:access_role_id].present?

    if member.save
      render json: member
    else
      render json: { error: 'Failed to update member' }, status: :unprocessable_content
    end
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  private

  def company_member_params
    params.expect(company_member: [:access_role_id])
  end
end
