class PayeePayRatesController < ApplicationController
  include SecureParams

  before_action :set_payee
  before_action :set_payee_pay_rate, only: %i[show update destroy]

  def index
    authorize @payee, :show?
    pay_rates = @payee.internal_payee_engagement&.payee_pay_rates&.kept || PayeePayRate.none

    # Filter to active records only when company union transition status is stable
    company = @payee.payable.company
    pay_rates = pay_rates.active_records if company.union_transition_status == 'stable'

    @payee_pay_rates = policy_scope(pay_rates, policy_scope_class: PayeePolicy::Scope)
    render json: @payee_pay_rates
  end

  def show
    authorize @payee, :show?
    render json: @payee_pay_rate
  end

  def create
    authorize @payee, :update?

    engagement = @payee.internal_payee_engagement
    unless engagement
      return render json: { status: 'error', message: 'No internal payee engagement found' },
                    status: :unprocessable_content
    end
    unless params[:pay_rates].is_a?(Array)
      return render json: { status: 'error', message: 'pay_rates must be an array' },
                    status: :unprocessable_content
    end

    # Clear existing rates and create new ones
    effective_date = get_effective_date(engagement)
    company = engagement.payee.payable.company

    # End existing pay rates only during union transition
    if company.union_transition_status == 'pending'
      acknowledgment = company.union_transition_acknowledgments.find_by(payee: @payee)

      if acknowledgment && !acknowledgment.acknowledged['pay_rate']
        engagement.payee_pay_rates.kept.where(effective_end_date: nil).find_each do |existing_rate|
          existing_rate.update!(effective_end_date: effective_date - 1.day)
        end
      end
    end

    created_pay_rates = params[:pay_rates].map do |rate_params|
      if acknowledgment && !acknowledgment.acknowledged['pay_rate']
        rate_params[:classification] = 'default'
      end
      engagement.payee_pay_rates.create!(
        amount: rate_params[:amount],
        period: rate_params[:period],
        cost_code: rate_params[:cost_code],
        earning_code: rate_params[:earning_code],
        classification: rate_params[:classification] || 'other',
        effective_start_date: effective_date,
        effective_end_date: nil
      )
    end

    @payee.check_and_update_onboarded_status
    render json: { status: 'success', pay_rates: created_pay_rates }, status: :created
  rescue StandardError => e
    render json: {
      status: 'error',
      message: 'Failed to create pay rates',
      errors: [sanitize_for_log(e.message)]
    }, status: :unprocessable_content
  end

  def update
    authorize @payee, :update?

    if @payee_pay_rate.update(params.expect(payee_pay_rate: %i[amount period cost_code earning_code
                                                               classification]))
      @payee.check_and_update_onboarded_status
      render json: @payee_pay_rate
    else
      render json: {
        status: 'error',
        message: 'Failed to update pay rate',
        errors: @payee_pay_rate.errors.full_messages
      }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @payee, :update?

    @payee_pay_rate.discard
    head :no_content
  end

  private

  def set_payee
    return unless validate_numeric_id(:payee_id)

    @payee = find_company_scoped_payee(params[:payee_id])
  end

  def set_payee_pay_rate
    return unless validate_numeric_id(:id)

    @payee_pay_rate = @payee.internal_payee_engagement.payee_pay_rates.kept.find(params[:id].to_i)
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Pay rate not found' }, status: :not_found
  end

  def get_effective_date(engagement)
    company = engagement.payee.payable.company

    if company.union_transition_status == 'pending'
      company.effective_start_date
    else
      last_pay_rate = engagement.payee_pay_rates.kept.order(effective_start_date: :desc).first
      last_pay_rate&.effective_start_date || company.payroll_config&.start_date
    end
  end
end
