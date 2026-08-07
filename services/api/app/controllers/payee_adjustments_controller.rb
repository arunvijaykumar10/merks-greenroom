class PayeeAdjustmentsController < ApplicationController
  include SecureParams

  before_action :set_payee
  before_action :set_payee_adjustment, only: %i[show update destroy]

  def index
    authorize @payee, :show?
    adjustments = @payee.internal_payee_engagement&.payee_adjustments&.kept || PayeeAdjustment.none

    # Filter to active records only when company union transition status is stable
    company = @payee.payable.company
    adjustments = adjustments.active_records if company.union_transition_status == 'stable'

    @payee_adjustments = policy_scope(adjustments, policy_scope_class: PayeePolicy::Scope)
    render json: @payee_adjustments
  end

  def show
    authorize @payee, :show?
    render json: @payee_adjustment
  end

  def create
    authorize @payee, :update?

    unless @payee.internal_payee_engagement
      return render json: { status: 'error', message: 'No internal payee engagement found' },
                    status: :unprocessable_content
    end
    unless params[:adjustments].is_a?(Array)
      return render json: { status: 'error', message: 'adjustments must be an array' },
                    status: :unprocessable_content
    end

    created_adjustments = params[:adjustments].map do |adj_params|
      effective_start_date = get_effective_start_date(adj_params[:adjustment_type])
      company = @payee.payable.company

      # End existing adjustments only during union transition for increment type
      if company.union_transition_status == 'pending' && adj_params[:adjustment_type] == 'increment'
        acknowledgment = company.union_transition_acknowledgments.find_by(payee: @payee)

        if acknowledgment && !acknowledgment.acknowledged['increment']
          @payee.internal_payee_engagement.payee_adjustments.kept
                .where(effective_end_date: nil, adjustment_type: 'increment')
                .find_each { |existing_adj| existing_adj.update!(effective_end_date: effective_start_date - 1.day) }
        end
      end

      attrs = {
        adjustment_type: adj_params[:adjustment_type],
        amount: adj_params[:amount],
        frequency: adj_params[:frequency],
        cost_code: adj_params[:cost_code],
        effective_start_date: effective_start_date,
        effective_end_date: nil
      }

      attrs[:category] = adj_params[:category]

      adjustment = @payee.internal_payee_engagement.payee_adjustments.build(attrs)

      unless adjustment.save
        render json: {
          status: 'error',
          message: 'Failed to create payee adjustments',
          errors: adjustment.errors.full_messages
        }, status: :unprocessable_content
        return
      end

      adjustment
    end

    @payee.check_and_update_onboarded_status
    render json: { status: 'success', adjustments: created_adjustments }, status: :created
  end

  def update
    authorize @payee, :update?

    # Only include parameters that are actually provided
    attrs = {}
    attrs[:adjustment_type] = params[:adjustment_type] if params.key?(:adjustment_type)
    attrs[:amount] = params[:amount] if params.key?(:amount)
    attrs[:frequency] = params[:frequency] if params.key?(:frequency)
    attrs[:cost_code] = params[:cost_code] if params.key?(:cost_code)
    attrs[:category] = params[:category] if params.key?(:category)

    if @payee_adjustment.update(attrs)
      @payee.check_and_update_onboarded_status
      render json: @payee_adjustment
    else
      render json: {
        status: 'error',
        message: 'Failed to update payee adjustment',
        errors: @payee_adjustment.errors.full_messages
      }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @payee, :update?
    @payee_adjustment.discard
    @payee.check_and_update_onboarded_status
    head :no_content
  end

  private

  def set_payee
    return unless validate_numeric_id(:payee_id)

    @payee = find_company_scoped_payee(params[:payee_id])
  end

  def set_payee_adjustment
    return unless validate_numeric_id(:id)

    @payee_adjustment = PayeeAdjustment.kept.find_by!(
      id: params[:id],
      internal_payee_engagement: @payee.internal_payee_engagement
    )
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Adjustment not found' }, status: :not_found
  end

  def get_effective_start_date(adjustment_type)
    return Date.current if adjustment_type == 'allowance'

    company = @payee.payable.company

    if company.union_transition_status == 'pending'
      company.effective_start_date
    else
      last_pay_rate = @payee.internal_payee_engagement.payee_pay_rates.kept.order(effective_start_date: :desc).first
      last_pay_rate&.effective_start_date || company.payroll_config&.start_date
    end
  end
end
