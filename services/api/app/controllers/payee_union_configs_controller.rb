class PayeeUnionConfigsController < ApplicationController
  include SecureParams

  before_action :set_payee
  before_action :set_internal_payee_engagement
  before_action :set_payee_union_config, only: %i[show update destroy]

  def show
    authorize @payee
    @message = 'Payee union configuration retrieved successfully'
    render :show
  end

  def create
    authorize @payee
    @payee_union_config = PayeeUnionConfig.new(payee_union_config_params)
    @payee_union_config.internal_payee_engagement = @internal_payee_engagement
    @payee_union_config.effective_start_date = get_effective_start_date
    @payee_union_config.effective_end_date = nil

    # End previous union config if exists
    existing_config = PayeeUnionConfig.where(internal_payee_engagement: @internal_payee_engagement)
                                      .order(effective_start_date: :desc)
                                      .first
    if existing_config&.persisted?
      existing_config.update!(effective_end_date: @payee_union_config.effective_start_date - 1.day)
    end

    # Resolve or create access role for job title
    if params.dig(:payee_union_config, :job_title).present?
      access_role_id = resolve_or_create_access_role(params[:payee_union_config][:job_title])
      @payee_union_config.job_title_id = access_role_id

      # Update CompanyMember access_role if payee is CompanyMember
      if @payee.payable.is_a?(CompanyMember)
        @payee.payable.update!(access_role_id: access_role_id)
      end
    end

    if @payee_union_config.save
      @payee_union_config.reload
      @message = 'Payee union configuration created successfully'
      @payee.check_and_update_onboarded_status
      render :show, status: :created
    else
      render_error_response(@payee_union_config.errors.full_messages)
    end
  end

  def update
    authorize @payee

    # Resolve or create access role for job title
    if params.dig(:payee_union_config, :job_title).present?
      access_role_id = resolve_or_create_access_role(params[:payee_union_config][:job_title])
      @payee_union_config.job_title_id = access_role_id

      # Update CompanyMember access_role if payee is CompanyMember
      if @payee.payable.is_a?(CompanyMember)
        @payee.payable.update!(access_role_id: access_role_id)
      end
    end

    # Only update with permitted params if they exist
    update_params = params[:payee_union_config]&.permit(:union_association_id, :is_union_member, :department, :role) || {}
    if @payee_union_config.update(update_params)
      @payee_union_config.reload
      @message = 'Payee union configuration updated successfully'
      @payee.check_and_update_onboarded_status
      render :show, status: :ok
    else
      render_error_response(@payee_union_config.errors.full_messages)
    end
  end

  def destroy
    authorize @payee
    @payee_union_config.discard
    head :no_content
  end

  private

  def set_payee
    return unless validate_numeric_id(:payee_id)

    @payee = find_company_scoped_payee(params[:payee_id])
  end

  def set_internal_payee_engagement
    @internal_payee_engagement = @payee.internal_payee_engagement
    head :not_found unless @internal_payee_engagement
  end

  def set_payee_union_config
    @payee_union_config = PayeeUnionConfig.find(params[:id])
  end

  def payee_union_config_params
    # amazonq-ignore-next-line CWE-915: Uses strong parameters with explicit permit - mass assignment protected
    params.expect(payee_union_config: %i[union_association_id is_union_member department role])
  end

  def render_error_response(errors)
    render json: { status: 'error', message: errors }, status: :unprocessable_content
  end

  def resolve_or_create_access_role(job_title)
    # Try to find existing access role by ID
    if job_title.to_s.match?(/\A\d+\z/) && AccessRole.exists?(job_title.to_i)
      return job_title.to_i
    end

    # Find or create by name for non-union
    role = AccessRole.find_or_create_by!(name: job_title) do |r|
      r.role_type = 'employee'
      r.category = 'non-union'
    end
    role.id
  end

  def get_effective_start_date
    company = @payee.payable.company

    if company.union_transition_status == 'pending'
      company.effective_start_date
    else
      last_pay_rate = @internal_payee_engagement.payee_pay_rates.kept.order(effective_start_date: :desc).first
      last_pay_rate&.effective_start_date || company.payroll_config&.start_date
    end
  end
end
