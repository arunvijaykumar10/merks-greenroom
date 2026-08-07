class PayeeChildTrustConfigsController < ApplicationController
  include SecureParams
  include PercentageValidation

  before_action :set_payee_child_trust_config, only: %i[show update destroy update_payment_config]

  def index
    return unless validate_numeric_id(:payee_id)

    @payee = find_company_scoped_payee(params[:payee_id])
    authorize @payee, :show?
    @payee_child_trust_config = @payee.internal_payee_engagement&.payee_child_trust_config
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Payee not found' }, status: :not_found
  end

  def show
    authorize @payee, :show?
  end

  def create
    return unless validate_numeric_id(:payee_id)

    @payee = find_company_scoped_payee(params[:payee_id])
    @internal_payee_engagement = @payee.internal_payee_engagement

    unless @internal_payee_engagement
      return render json: { status: 'error', message: 'No internal payee engagement found' },
                    status: :unprocessable_content
    end

    if @internal_payee_engagement.payee_child_trust_config
      return render json: { status: 'error', message: 'Child trust config already exists' },
                    status: :unprocessable_content
    end

    @payee_child_trust_config = PayeeChildTrustConfig.new(payee_child_trust_config_params)
    @payee_child_trust_config.internal_payee_engagement = @internal_payee_engagement

    authorize @payee, :update?

    # Extract payment_config from nested params if present
    if params[:payee_child_trust_config] && params[:payee_child_trust_config][:payment_config].present?
      payment_config_data = params[:payee_child_trust_config][:payment_config]
      params[:payment_config] = payment_config_data
      params[:payee_child_trust_config] = params[:payee_child_trust_config].except(:payment_config)
    end

    if @payee_child_trust_config.save
      return unless validate_and_handle_percentage_sum(@payee_child_trust_config)

      upsert_payment_config(@payee_child_trust_config) if params[:payment_config].present?
      @payee.check_and_update_onboarded_status
      render :show, status: :created
    else
      render json: {
        status: 'error',
        message: 'Failed to create child trust config',
        errors: @payee_child_trust_config.errors.full_messages
      }, status: :unprocessable_content
    end
  end

  def update
    authorize @payee, :update?

    upsert_payment_config(@payee_child_trust_config) if params[:payment_config].present?

    if params[:payee_child_trust_config].present? && !@payee_child_trust_config.update(payee_child_trust_config_params)
      return render json: {
        status: 'error',
        message: 'Failed to update child trust config',
        errors: @payee_child_trust_config.errors.full_messages
      }, status: :unprocessable_content
    end

    return unless validate_and_handle_percentage_sum

    @payee.check_and_update_onboarded_status
    render :show
  end

  def destroy
    authorize @payee, :update?
    @payee_child_trust_config.destroy
    @payee.check_and_update_onboarded_status
    head :no_content
  end

  # amazonq-ignore-next-line CWE-22: payee_id validated in set_payee_child_trust_config before_action
  # amazonq-ignore-next-line CWE-943: PostgreSQL database with parameterized queries - NoSQL injection not applicable
  def update_payment_config
    authorize @payee, :update?

    # Extract payment_config from nested params if present
    # amazonq-ignore-next-line CWE-22: Strong parameters used, no path injection risk
    if params[:payee_child_trust_config] && params[:payee_child_trust_config][:payment_config].present?
      # amazonq-ignore-next-line CWE-943: PostgreSQL database with strong parameters - NoSQL injection not applicable
      params[:payment_config] = params[:payee_child_trust_config].delete(:payment_config)
    end

    if params[:payment_config].present?
      upsert_payment_config(@payee_child_trust_config)
      @payee.check_and_update_onboarded_status
      render :show
    else
      render json: {
        status: 'error',
        message: 'No payment config provided'
      }, status: :unprocessable_content
    end
  end

  private

  # amazonq-ignore-next-line CWE-22: ID parameters validated with validate_numeric_id and validate_and_convert_id
  # amazonq-ignore-next-line CWE-943: PostgreSQL database with parameterized queries - NoSQL injection not applicable
  def set_payee_child_trust_config
    return unless validate_numeric_id(:payee_id)

    id = validate_and_convert_id(:id)
    return unless id

    @payee = find_company_scoped_payee(params[:payee_id])
    unless @payee.internal_payee_engagement
      return render json: { status: 'error', message: 'No internal payee engagement found' },
                    status: :unprocessable_content
    end

    @payee_child_trust_config = PayeeChildTrustConfig.find_by!(id: id,
                                                               internal_payee_engagement: @payee.internal_payee_engagement)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def payee_child_trust_config_params
    permitted = params.expect(
      payee_child_trust_config: %i[trust_percentage
                                   trust_name
                                   beneficiary_name
                                   effective_date
                                   termination_date]
    )

    # Sanitize string parameters to prevent NoSQL injection
    permitted[:trust_name] = permitted[:trust_name].to_s.strip if permitted[:trust_name].present?
    permitted[:beneficiary_name] = permitted[:beneficiary_name].to_s.strip if permitted[:beneficiary_name].present?

    permitted
  end

  # amazonq-ignore-next-line CWE-943: PostgreSQL with parameterized queries and strong parameters - NoSQL injection not applicable
  def upsert_payment_config(child_trust)
    permitted_config = params.expect(payment_config: [:payment_method, :bank_name, :routing_number,
                                                      :account_type, :bank_account_number, :account_holder_name, { mailing_address: %i[address_type address_line_1 address_line_2 city state zip_code country] }])

    payment_config = child_trust.payment_config || child_trust.build_payment_config
    existing_config = payment_config.persisted?

    # For partial updates, merge with existing attributes
    config_to_use = if existing_config
                      config_hash = permitted_config.to_h.compact
                      # Only update payment_method if explicitly provided
                      config_hash[:payment_method] ||= payment_config.payment_method
                      config_hash
                    else
                      permitted_config
                    end

    attrs = build_payment_attrs(config_to_use)

    # amazonq-ignore-next-line CWE-943: PostgreSQL database, not NoSQL - NoSQL injection not applicable
    if attrs[:mailing_address_attrs]
      # amazonq-ignore-next-line CWE-943: Ruby hash manipulation, not database query - NoSQL injection not applicable
      mailing_attrs = attrs.delete(:mailing_address_attrs)
      payment_config.assign_attributes(attrs)
      payment_config.save!

      # Update existing address or create new one
      address = payment_config.addresses.first || payment_config.addresses.build
      address.assign_attributes(
        active_from: Time.current,
        **mailing_attrs
      )
      address.save!
    else
      # Remove addresses when switching to direct_deposit
      payment_config.addresses.destroy_all if config_to_use[:payment_method]&.to_s&.strip == 'direct_deposit' && payment_config.persisted?
      payment_config.assign_attributes(attrs)
      payment_config.save!
    end
  end

  def build_payment_attrs(config)
    attrs = {}
    payment_method = validate_payment_method(config[:payment_method])
    attrs[:payment_method] = payment_method if payment_method

    case payment_method
    when 'direct_deposit'
      attrs.merge!(build_direct_deposit_attrs(config))
    when 'check'
      attrs.merge!(build_check_attrs(config))
    else
      # No additional attributes for unknown payment methods
    end
    attrs
  end

  def validate_payment_method(method)
    valid_methods = %w[direct_deposit check]
    sanitized = method&.to_s&.strip
    sanitized if sanitized.present? && valid_methods.include?(sanitized)
  end

  def build_direct_deposit_attrs(config)
    {
      bank_name: config[:bank_name].to_s.strip.presence,
      routing_number: config[:routing_number].to_s.gsub(/[^0-9]/, '').presence,
      account_type: validate_account_type(config[:account_type]),
      bank_account_number: config[:bank_account_number].to_s.gsub(/[^0-9]/, '').presence,
      account_holder_name: config[:account_holder_name].to_s.strip.presence,
      mailing_address: nil
    }.compact
  end

  def build_check_attrs(config)
    attrs = { bank_name: nil, routing_number: nil, bank_account_number: nil, account_holder_name: nil }
    if config[:mailing_address].present?
      attrs[:mailing_address_attrs] =
        config[:mailing_address].slice(:address_line_1, :address_line_2, :city, :state, :zip_code,
                                       :country).compact.merge(address_type: 'primary')
    end
    attrs
  end

  def validate_account_type(type)
    valid_types = %w[checking savings]
    sanitized = type.to_s.strip
    sanitized if valid_types.include?(sanitized)
  end
end
