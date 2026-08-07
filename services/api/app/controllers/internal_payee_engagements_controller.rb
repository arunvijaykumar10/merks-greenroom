class InternalPayeeEngagementsController < ApplicationController
  include SecureParams

  before_action :set_payee
  before_action :set_internal_payee_engagement, only: %i[show update]

  def show
    authorize @payee, :show?
  end

  def create
    authorize @payee, :update?

    if @payee.internal_payee_engagement.present?
      return render json: {
        status: 'error',
        message: 'Internal payee engagement already exists for this payee'
      }, status: :unprocessable_content
    end

    @internal_payee_engagement = InternalPayeeEngagement.new(internal_payee_engagement_params)
    @internal_payee_engagement.payee = @payee

    if @internal_payee_engagement.save
      @payee.check_and_update_onboarded_status
      render :create, status: :created
    else
      render_error_response('Failed to create internal payee engagement',
                            @internal_payee_engagement.errors.full_messages)
    end
  end

  def update
    authorize @payee, :update?

    if @internal_payee_engagement.update(internal_payee_engagement_params)
      @payee.check_and_update_onboarded_status
      render :update
    else
      render_error_response('Failed to update internal payee engagement',
                            @internal_payee_engagement.errors.full_messages)
    end
  end

  private

  def set_payee
    return unless validate_numeric_id(:payee_id)

    @payee = find_company_scoped_payee(params[:payee_id])
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Payee not found' }, status: :not_found
  end

  def set_internal_payee_engagement
    return unless validate_numeric_id(:id)

    @internal_payee_engagement = @payee.internal_payee_engagement

    return if @internal_payee_engagement&.id == params[:id].to_i

    render json: {
      status: 'error',
      message: 'Internal payee engagement not found'
    }, status: :not_found
    false
  end

  def internal_payee_engagement_params
    params.expect(internal_payee_engagement: [benefits: %i[opt_in_401k opt_in_401k_percentage]])
  end

  def render_error_response(message, errors)
    render json: {
      status: 'error',
      message: message,
      errors: errors
    }, status: :unprocessable_content
  end
end
