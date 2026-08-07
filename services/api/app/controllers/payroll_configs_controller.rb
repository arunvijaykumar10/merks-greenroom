class PayrollConfigsController < ApplicationController
  include SecureParams
  include StageManageable

  before_action :set_company
  before_action :set_payroll_config, only: %i[show update destroy]

  def show
    @payroll_config = @company.payroll_config || @company.build_payroll_config
    authorize @payroll_config, policy_class: CompanyScopedPolicy
    render :show
  end

  def upsert
    setup_payroll_config
    return unless @payroll_config

    authorize @payroll_config, policy_class: CompanyScopedPolicy

    return render_config_errors unless @payroll_config.update(payroll_config_params)

    update_checkhq_integration unless payroll_config_params['start_date'].nil?
    render_success_response
  end

  def create
    upsert
  end

  def update
    upsert
  end

  def destroy
    authorize @payroll_config, policy_class: CompanyScopedPolicy
    if @payroll_config
      @payroll_config.discard
      head :no_content
    else
      head :not_found
    end
  end

  private

  def setup_payroll_config
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = policy_scope(Company).find(id)
    @payroll_config = @company.payroll_config || @company.build_payroll_config
  end

  def update_checkhq_integration
    return if @company.ext_api_id.blank?

    check_hq_service = CheckHqCompanyService.new
    calculated_params = PayrollCalculator.calculate(
      payroll_config_params[:start_date],
      payroll_config_params[:frequency]
    )

    update_company_in_checkhq(check_hq_service)
    update_pay_schedule_in_checkhq(check_hq_service, calculated_params)
  end

  def update_company_in_checkhq(service)
    company_params = {
      pay_frequency: payroll_config_params[:frequency],
      start_date: payroll_config_params[:start_date]
    }
    company_result = service.update_company(@company.ext_api_id, company_params)

    return if company_result[:success]

    render_checkhq_error("Check HQ company update failed: #{company_result[:error]}", company_result[:details])
    raise ActiveRecord::Rollback
  end

  def update_pay_schedule_in_checkhq(service, calculated_params)
    pay_schedule_params = {
      company: @company.ext_api_id,
      name: "#{payroll_config_params[:frequency].capitalize} Pay Schedule",
      pay_frequency: payroll_config_params[:frequency],
      first_payday: calculated_params[:first_payday],
      first_period_end: calculated_params[:first_period_end]
    }

    schedule_result = if @payroll_config.ext_api_id.present?
                        service.update_pay_schedule(@payroll_config.ext_api_id, pay_schedule_params)
                      else
                        result = service.create_pay_schedule(pay_schedule_params)
                        @payroll_config.update_column(:ext_api_id, result[:data]['id']) if result[:success]
                        result
                      end

    return if schedule_result[:success]

    render_checkhq_error("Check HQ pay schedule operation failed: #{schedule_result[:error]}", schedule_result[:details])
    raise ActiveRecord::Rollback
  end

  def render_checkhq_error(message, details)
    render json: {
      status: 'error',
      message: [message],
      details: details
    }, status: :unprocessable_content
  end

  def render_config_errors
    render json: { status: 'error', message: @payroll_config.errors.full_messages }, status: :unprocessable_content
  end

  def render_success_response
    mark_stage_status(@company, 'company_details', @payroll_config.filling_status)
    # Update signature stage when payroll config changes
    @company.send(:signature_completed)
    @message = @payroll_config.persisted? ? 'Company payroll configuration saved successfully' : 'Created new company payroll configuration'
    render :show, status: :ok
  end

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = policy_scope(Company).find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_payroll_config
    @payroll_config = @company.payroll_config
  end

  def payroll_config_params
    params.expect(payroll_config: %i[frequency period start_date check_start_number active
                                     calculation_mode check_delivery_preference])
  end
end
