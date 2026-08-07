class PayrollIncrementsController < ApplicationController
  include BulkOperations
  include SecureParams

  before_action :set_company
  before_action :set_payroll_run
  before_action :set_payroll_line_item
  before_action :set_increment, only: %i[show update destroy]

  def index
    authorize @payroll_line_item, :show?
    @increments = @payroll_line_item.payrollable.payroll_increments
  end

  def show
    authorize @increment
  end

  def create
    @increment = @payroll_line_item.payrollable.payroll_increments.build(increment_params)
    @increment.payroll_line_item = @payroll_line_item
    authorize @increment

    if @increment.save
      recalculate_employee
      render :show, status: :created
    else
      render json: { status: 'error', errors: @increment.errors.full_messages }, status: :unprocessable_content
    end
  end

  def update
    authorize @increment

    if @increment.update(increment_params)
      recalculate_employee
      render :show
    else
      render json: { status: 'error', errors: @increment.errors.full_messages }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @increment
    @increment.destroy
    recalculate_employee
    head :no_content
  end

  def bulk
    authorize @payroll_line_item, :update?
    results = { created: [], updated: [], deleted: [], errors: [] }

    (params[:create] || []).each do |item_params|
      increment = @payroll_line_item.payrollable.payroll_increments.build(permitted_params(item_params))
      increment.payroll_line_item = @payroll_line_item
      if increment.save
        results[:created] << { id: increment.id }
      else
        results[:errors] << format_errors(increment)
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:update] || []).each do |item_params|
      increment = @payroll_line_item.payrollable.payroll_increments.find(item_params[:id])
      if increment.update(permitted_params(item_params.except(:id)))
        results[:updated] << { id: increment.id }
      else
        results[:errors] << format_errors(increment)
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:delete] || []).each do |item_id|
      increment = @payroll_line_item.payrollable.payroll_increments.find(item_id)
      increment.destroy
      results[:deleted] << item_id
    rescue StandardError => e
      results[:errors] << e.message
    end

    recalculate_employee if results[:created].any? || results[:updated].any? || results[:deleted].any?
    render_bulk_response(results)
  end

  private

  def set_company
    company_id = validate_and_convert_id(:company_id)
    return unless company_id

    @company = policy_scope(Company).find(company_id)
  rescue ActiveRecord::RecordNotFound
    Rails.logger.error "Company not found: company_id=#{company_id}, user=#{Current.user_profile&.id}"
    head :not_found
  end

  def set_payroll_run
    payroll_run_id = validate_and_convert_id(:payroll_run_id)
    return unless payroll_run_id

    @payroll_run = @company.payroll_runs.find(payroll_run_id)
  rescue ActiveRecord::RecordNotFound
    Rails.logger.error "Payroll run not found: company_id=#{@company&.id}, payroll_run_id=#{payroll_run_id}"
    head :not_found
  end

  def set_payroll_line_item
    payroll_employee_id = validate_and_convert_id(:payroll_employee_id)
    Rails.logger.info "Looking for payroll_employee_id: #{payroll_employee_id}, params: #{params.inspect}"
    return unless payroll_employee_id

    @payroll_employee = @payroll_run.payroll_employees.find(payroll_employee_id)
    @payroll_line_item = @payroll_employee.payroll_line_item

    unless @payroll_line_item
      Rails.logger.error "PayrollLineItem not found for employee #{payroll_employee_id}"
      render json: { error: 'PayrollLineItem not found. Please ensure the employee was properly created.' }, status: :not_found
      nil
    end
  rescue ActiveRecord::RecordNotFound
    Rails.logger.error "PayrollEmployee not found: payroll_run_id=#{@payroll_run&.id}, payroll_employee_id=#{payroll_employee_id}"
    head :not_found
  end

  def set_increment
    id = validate_and_convert_id(:id)
    return unless id

    @increment = @payroll_line_item.payrollable.payroll_increments.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def increment_params
    params.expect(payroll_increment: %i[increment_type description rate units amount cost_code
                                        class_code])
  end

  def permitted_params(params)
    params.permit(:increment_type, :description, :rate, :units, :amount, :cost_code, :class_code)
  end

  def recalculate_employee
    @payroll_employee.recalculate!
    @payroll_employee.payroll_line_item&.populate_line_item_data!
    @payroll_employee.payroll_line_item&.save!
  end
end
