class PaymentConfigsController < ApplicationController
  include AddressValidation
  include SecureParams

  before_action :set_payee
  before_action :set_payment_config, only: %i[show update destroy]

  def show
    authorize @payee, :show?

    render json: {
      status: 'success',
      message: 'Payment configuration retrieved successfully',
      data: { payment_config: @payment_config.as_json(include: :addresses) }
    }
  end

  def create
    authorize @payee, :update?

    @payee.payment_config.presence&.update(payment_config_params)

    # Create payment config
    @payment_config = PaymentConfig.new(payment_config_params)
    @payment_config.paymentable = @payee

    # Create address if provided
    if params[:payment_config][:mailing_address].present?
      validate_address(params[:payment_config][:mailing_address])
      Address.create!(
        addressable: @payment_config,
        address_type: 'primary',
        active_from: Time.current,
        **params[:payment_config][:mailing_address].permit(
          :address_line_1, :address_line_2,
          :city, :state, :zip_code, :country
        )
      )
    end

    if @payment_config.save
      create_check_hq_bank_account
      # Check if onboarding is complete
      @payee.check_and_update_onboarded_status

      render json: {
        status: 'success',
        message: 'Payment configuration created successfully',
        data: { payment_config: @payment_config.as_json(include: :addresses) }
      }, status: :created
    else
      render json: {
        status: 'error',
        message: 'Failed to create payment configuration',
        errors: @payment_config.errors.full_messages
      }, status: :unprocessable_content
      raise ActiveRecord::Rollback
    end
  end

  def update
    authorize @payee, :update?
    # Update address if provided
    if params[:payment_config][:mailing_address].present?
      validate_address(params[:payment_config][:mailing_address])
      if @payment_config.mailing_address.present?
        @payment_config.mailing_address.update!(
          params[:payment_config][:mailing_address].permit(
            :address_line_1, :address_line_2,
            :city, :state, :zip_code, :country
          )
        )
      else
        Address.create!(
          addressable: @payment_config,
          address_type: 'primary',
          active_from: Time.current,
          **params[:payment_config][:mailing_address].permit(
            :address_line_1, :address_line_2,
            :city, :state, :zip_code, :country
          )
        )
      end
    end

    # Update payment config
    if @payment_config.update(payment_config_params)
      update_check_hq_bank_account
      # Check if onboarding is complete
      @payee.check_and_update_onboarded_status

      render json: {
        status: 'success',
        message: 'Payment configuration updated successfully',
        data: { payment_config: @payment_config.as_json(include: :addresses) }
      }
    else
      render json: {
        status: 'error',
        message: 'Failed to update payment configuration',
        errors: @payment_config.errors.full_messages
      }, status: :unprocessable_content
      raise ActiveRecord::Rollback
    end
  end

  def destroy
    authorize @payee, :update?

    mailing_address = @payment_config.mailing_address

    @payment_config.destroy

    # Delete associated address if present (after payment config is deleted)
    mailing_address&.destroy

    # Update onboarded status since a required component was removed
    @payee.update!(onboarded: false)

    render json: {
      status: 'success',
      message: 'Payment configuration deleted successfully'
    }
  end

  private

  def set_payee
    id = validate_and_convert_id(:payee_id)
    return unless id

    @payee = policy_scope(Payee).find(id)
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Payee not found' }, status: :not_found
  end

  def set_payment_config
    if params[:id].present?
      id = validate_and_convert_id(:id)
      return unless id

      @payment_config = PaymentConfig.find_by(id: id, paymentable: @payee)
    else
      @payment_config = @payee.payment_config
    end

    return if @payment_config

    render json: {
      status: 'error',
      message: 'Payment configuration not found for this payee'
    }, status: :not_found
  end

  def payment_config_params
    params.expect(
      payment_config: %i[payment_method
                         bank_name
                         routing_number
                         account_type
                         bank_account_number
                         account_holder_name]
    )
  end

  def create_check_hq_bank_account
    return if @payee.ext_api_id.blank?
    return unless @payment_config.payment_method == 'direct_deposit'

    bank_account_data = build_bank_account_data

    bank_account_service = CheckHqBankAccountService.new
    result = bank_account_service.create_bank_account(bank_account_data)

    if result && result['id']
      @payment_config.update_column(:ext_api_id, result['id'])
    end
  rescue StandardError => e
    Rails.logger.error "Check HQ bank account creation failed: #{e.message}"
    # Don't raise error to avoid blocking payment config creation
  end

  def update_check_hq_bank_account
    return if @payee.ext_api_id.blank?
    return unless @payment_config.payment_method == 'direct_deposit'
    return if @payment_config.ext_api_id.blank?

    bank_account_data = build_bank_account_data

    bank_account_service = CheckHqBankAccountService.new
    bank_account_service.update_bank_account(@payment_config.ext_api_id, bank_account_data)
  rescue StandardError => e
    Rails.logger.error "Check HQ bank account update failed: #{e.message}"
    # Don't raise error to avoid blocking payment config update
  end

  def build_bank_account_data
    bank_account_data = {
      raw_bank_account: {
        account_number: @payment_config.bank_account_number,
        routing_number: @payment_config.routing_number,
        institution_name: @payment_config.bank_name,
        subtype: @payment_config.account_type&.downcase || 'checking'
      }
    }

    if @payee.payee_type == 'employee'
      bank_account_data[:employee] = @payee.ext_api_id
    else
      bank_account_data[:contractor] = @payee.ext_api_id
    end

    bank_account_data
  end
end
