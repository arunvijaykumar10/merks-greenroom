class BankConfigsController < ApplicationController
  include SecureParams
  include StageManageable

  before_action :set_company
  before_action :set_bank_config, only: %i[show update destroy]

  def show
    @bank_config = @company.bank_config || @company.build_bank_config
    authorize @bank_config, policy_class: CompanyScopedPolicy
    render :show
  end

  def upsert
    @bank_config = @company.bank_config || @company.build_bank_config
    authorize @bank_config, policy_class: CompanyScopedPolicy

    if @bank_config.update(bank_config_params)
      update_check_hq_bank_account if @company.ext_api_id.present? && @bank_config.filling_status == 'complete'

      mark_stage_status(@company, 'bank_config', @bank_config.filling_status)
      @message = if @bank_config.persisted?
                   'Bank configuration saved successfully'
                 else
                   'Created new company bank configuration'
                 end
      render :show, status: :ok
    else
      render json: { status: 'error', message: @bank_config.errors.full_messages }, status: :unprocessable_content
    end
  end

  def create
    upsert
  end

  def update
    upsert
  end

  def destroy
    return head :not_found unless @bank_config

    authorize @bank_config, policy_class: CompanyScopedPolicy
    @bank_config.discard
    head :no_content
  end

  private

  def set_company
    return unless validate_numeric_id(:company_id)

    @company = policy_scope(Company).find(params[:company_id].to_i)
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Company not found' }, status: :not_found
  end

  def set_bank_config
    @bank_config = @company.bank_config
  end

  def bank_config_params
    params.expect(bank_config: %i[bank_name account_number routing_number_ach routing_number_wire
                                  account_type active authorized default_method])
  end

  def update_check_hq_bank_account
    check_hq_service = CheckHqBankAccountService.new

    # Handle ACH bank account
    ach_params = build_check_hq_params('ach')
    ach_result = if @bank_config.ext_api_id_ach.present?
                   check_hq_service.update_bank_account(@bank_config.ext_api_id_ach, ach_params)
                 else
                   check_hq_service.create_bank_account(ach_params)
                 end

    # Handle Wire bank account
    wire_params = build_check_hq_params('wire')
    wire_result = if @bank_config.ext_api_id_wire.present?
                    check_hq_service.update_bank_account(@bank_config.ext_api_id_wire, wire_params)
                  else
                    check_hq_service.create_bank_account(wire_params)
                  end

    # Update bank config with both IDs
    update_bank_config_with_results(ach_result, wire_result)

    update_company_default_bank_account
  end

  def build_check_hq_params(type = 'ach')
    routing_number = if type == 'wire'
                       bank_config_params[:routing_number_wire] || @bank_config.routing_number_wire
                     else
                       bank_config_params[:routing_number_ach] || @bank_config.routing_number_ach
                     end

    {
      company: @company.ext_api_id,
      raw_bank_account: {
        account_number: bank_config_params[:account_number] || @bank_config.account_number,
        routing_number: routing_number,
        institution_name: bank_config_params[:bank_name] || @bank_config.bank_name,
        subtype: map_account_type(bank_config_params[:account_type]) || map_account_type(@bank_config.account_type)
      },
      metadata: {
        type: type
      }
    }
  end

  def update_company_default_bank_account
    bank_account_id = @bank_config.default_method == 'wire' ? @bank_config.ext_api_id_wire : @bank_config.ext_api_id_ach
    return unless bank_account_id

    company_service = CheckHqCompanyService.new
    company_update_result = company_service.update_company(@company.ext_api_id, { default_bank_account: bank_account_id })

    return if company_update_result[:success]

    @errors = ["Check HQ company default bank account update failed: #{company_update_result[:error]}"]
    render json: {
      status: 'error',
      message: @errors,
      details: company_update_result[:details]
    }, status: :unprocessable_content
    raise ActiveRecord::Rollback
  end

  def handle_check_hq_error(check_hq_result)
    @errors = ["Check HQ bank account update failed: #{check_hq_result[:error]}"]
    render json: {
      status: 'error',
      message: @errors,
      details: check_hq_result[:details]
    }, status: :unprocessable_content
    raise ActiveRecord::Rollback
  end

  def update_bank_config_with_results(ach_result, wire_result)
    updates = {}
    updates[:ext_api_id_ach] = ach_result['id'] if ach_result && ach_result['id']
    updates[:ext_api_id_wire] = wire_result['id'] if wire_result && wire_result['id']

    @bank_config.update!(updates) if updates.any?
  end

  def map_account_type(account_type)
    case account_type&.downcase
    when 'checking'
      'checking'
    when 'savings'
      'savings'
    else
      'checking'
    end
  end
end
