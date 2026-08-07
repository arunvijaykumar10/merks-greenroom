class PayrollOneTimePayeesController < ApplicationController
  include SecureParams

  before_action :set_payroll_run
  before_action :set_payroll_one_time_payee, only: %i[show update destroy]

  def index
    authorize @payroll_run, :show?
    @payroll_one_time_payees = policy_scope(@payroll_run.payroll_one_time_payees.includes(:addresses))
    render :index
  end

  def show
    authorize @payroll_one_time_payee
    render :show
  end

  def create
    @payroll_one_time_payee = @payroll_run.payroll_one_time_payees.build(payroll_one_time_payee_params)
    @payroll_one_time_payee.created_by = Current.user_profile&.id
    @payroll_one_time_payee.addresses.each { |address| address.active_from = Time.current }
    authorize @payroll_one_time_payee

    if @payroll_one_time_payee.save
      render :show, status: :created
    else
      render json: { errors: @payroll_one_time_payee.errors }, status: :unprocessable_content
    end
  end

  def update
    authorize @payroll_one_time_payee
    if @payroll_one_time_payee.update(payroll_one_time_payee_params)
      render :show
    else
      render json: { errors: @payroll_one_time_payee.errors }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @payroll_one_time_payee
    @payroll_one_time_payee.destroy
    head :no_content
  end

  def bulk
    authorize PayrollOneTimePayee

    results = { updated: [], deleted: [], errors: [] }

    (params[:update] || []).each do |item_params|
      one_time = @payroll_run.payroll_one_time_payees.find(item_params[:id])
      one_time.update!(item_params.except(:id))
      results[:updated] << { id: one_time.id }
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:delete] || []).each do |item_id|
      one_time = @payroll_run.payroll_one_time_payees.find(item_id)
      one_time.destroy
      results[:deleted] << item_id
    rescue StandardError => e
      results[:errors] << e.message
    end

    render json: {
      status: 'success',
      message: 'Bulk operations completed',
      data: results
    }
  end

  private

  def set_payroll_run
    payroll_run_id = validate_and_convert_id(:payroll_run_id)
    return unless payroll_run_id

    @payroll_run = PayrollRun.find(payroll_run_id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_payroll_one_time_payee
    id = validate_and_convert_id(:id)
    return unless id

    @payroll_one_time_payee = @payroll_run.payroll_one_time_payees.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def payroll_one_time_payee_params
    params.expect(
      payroll_one_time_payee: [:company_name, :ein, :account_number, :routing_number, :bank_name,
                               :amount, :cost_code, :class_name, :receipt,
                               { addresses_attributes: %i[id address_type address_line_1 address_line_2 city state zip_code _destroy] }]
    )
  end
end
