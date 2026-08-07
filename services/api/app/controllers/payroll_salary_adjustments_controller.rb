class PayrollSalaryAdjustmentsController < ApplicationController
  include BulkOperations
  include SecureParams

  before_action :set_company
  before_action :set_payroll_run
  before_action :set_payroll_line_item
  before_action :set_salary_adjustment, only: %i[show update destroy]

  def index
    @salary_adjustments = @payroll_employee.payroll_salary_adjustments.includes(:salary_adjustment_category)
  end

  def create
    @salary_adjustment = @payroll_employee.payroll_salary_adjustments.build(salary_adjustment_params)
    @salary_adjustment.payroll_line_item = @payroll_line_item
    authorize @salary_adjustment

    if @salary_adjustment.save
      recalculate_employee
      render :create, status: :created
    else
      render json: { status: 'error', errors: @salary_adjustment.errors.full_messages }, status: :unprocessable_content
    end
  end

  def update
    authorize @salary_adjustment

    if @salary_adjustment.update(salary_adjustment_params)
      recalculate_employee
      render :update
    else
      render json: { status: 'error', errors: @salary_adjustment.errors.full_messages }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @salary_adjustment
    @salary_adjustment.destroy
    recalculate_employee
    head :no_content
  end

  def bulk
    authorize @payroll_line_item, :update?
    results = { created: [], updated: [], deleted: [], errors: [] }

    (params[:create] || []).each do |item_params|
      adjustment = @payroll_employee.payroll_salary_adjustments.build(permitted_params(item_params))
      adjustment.payroll_line_item = @payroll_line_item
      if adjustment.save
        results[:created] << { id: adjustment.id }
      else
        results[:errors] << format_errors(adjustment)
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:update] || []).each do |item_params|
      adjustment = @payroll_employee.payroll_salary_adjustments.find(item_params[:id])
      if adjustment.update(permitted_params(item_params.except(:id)))
        results[:updated] << { id: adjustment.id }
      else
        results[:errors] << format_errors(adjustment)
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:delete] || []).each do |item_id|
      adjustment = @payroll_employee.payroll_salary_adjustments.find(item_id)
      adjustment.destroy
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
    head :not_found
  end

  def set_payroll_run
    payroll_run_id = validate_and_convert_id(:payroll_run_id)
    return unless payroll_run_id

    @payroll_run = @company.payroll_runs.find(payroll_run_id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_payroll_line_item
    payroll_employee_id = validate_and_convert_id(:payroll_employee_id)
    return unless payroll_employee_id

    @payroll_employee = @payroll_run.payroll_employees.find(payroll_employee_id)
    @payroll_line_item = @payroll_employee.payroll_line_item
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_salary_adjustment
    id = validate_and_convert_id(:id)
    return unless id

    @salary_adjustment = @payroll_employee.payroll_salary_adjustments.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def salary_adjustment_params
    params.expect(payroll_salary_adjustment: [:salary_adjustment_category_id, :rate, :units, :cost_code,
                                              :class_code, { prorate_data: %i[rate units cost_code class_code prorate] }])
  end

  def permitted_params(params)
    params.permit(:salary_adjustment_category_id, :rate, :units, :cost_code, :class_code)
  end

  def recalculate_employee
    @payroll_employee.recalculate!
    @payroll_employee.payroll_line_item&.populate_line_item_data!
    @payroll_employee.payroll_line_item&.save!
  end
end
