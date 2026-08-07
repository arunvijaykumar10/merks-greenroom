class PayrollAllowancesController < ApplicationController
  include BulkOperations
  include SecureParams

  before_action :set_company
  before_action :set_payroll_run
  before_action :set_payroll_line_item
  before_action :set_payroll_allowance, only: %i[show update destroy]

  def index
    authorize @payroll_line_item, :show?
    @payroll_allowances = @payroll_line_item.payrollable.payroll_allowances
    render json: @payroll_allowances.map { |a| allowance_json(a) }
  end

  def show
    authorize @payroll_allowance
    render json: allowance_json(@payroll_allowance)
  end

  def create
    @payroll_allowance = @payroll_line_item.payrollable.payroll_allowances.build(payroll_allowance_params)
    @payroll_allowance.payroll_line_item = @payroll_line_item
    authorize @payroll_allowance
    if @payroll_allowance.save
      recalculate_employee
      render json: allowance_json(@payroll_allowance), status: :created
    else
      render json: { error: 'Failed to process allowance' }, status: :unprocessable_content
    end
  end

  def update
    authorize @payroll_allowance
    if @payroll_allowance.update(payroll_allowance_params)
      recalculate_employee
      render json: allowance_json(@payroll_allowance)
    else
      render json: { error: 'Failed to update allowance' }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @payroll_allowance
    @payroll_allowance.destroy
    recalculate_employee
    head :no_content
  end

  def bulk
    authorize @payroll_line_item, :update?
    results = { created: [], updated: [], deleted: [], errors: [] }

    (params[:create] || []).each do |item_params|
      allowance = @payroll_line_item.payrollable.payroll_allowances.build(item_params.permit(:allowance_type,
                                                                                             :description, :amount, :cost_code, :class_code))
      allowance.payroll_line_item = @payroll_line_item
      if allowance.save
        results[:created] << { id: allowance.id }
      else
        results[:errors] << allowance.errors.full_messages.join(', ')
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:update] || []).each do |item_params|
      allowance = @payroll_line_item.payrollable.payroll_allowances.find(item_params[:id])
      if allowance.update(item_params.except(:id).permit(:allowance_type, :description, :amount, :cost_code,
                                                         :class_code))
        results[:updated] << { id: allowance.id }
      else
        results[:errors] << allowance.errors.full_messages.join(', ')
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:delete] || []).each do |item_id|
      allowance = @payroll_line_item.payrollable.payroll_allowances.find(item_id)
      allowance.destroy
      results[:deleted] << item_id
    rescue StandardError => e
      results[:errors] << e.message
    end
    recalculate_employee if results[:created].any? || results[:updated].any? || results[:deleted].any?
    render_bulk_response(results)
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = policy_scope(Company).find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_payroll_run
    id = validate_and_convert_id(:payroll_run_id)
    return unless id

    @payroll_run = @company.payroll_runs.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_payroll_line_item
    id = validate_and_convert_id(:payroll_employee_id)
    return unless id

    @payroll_employee = @payroll_run.payroll_employees.find(id)
    @payroll_line_item = @payroll_employee.payroll_line_item
  end

  def set_payroll_allowance
    id = validate_and_convert_id(:id)
    return unless id

    @payroll_allowance = @payroll_line_item.payrollable.payroll_allowances.find(id)
  end

  def payroll_allowance_params
    params.expect(payroll_allowance: %i[allowance_type description amount cost_code class_code])
  end

  def allowance_json(allowance)
    payroll_run = @payroll_line_item.payroll_run
    period_end = payroll_run.period_end
    class_code = period_end ? "w/e #{period_end.strftime('%d/%m/%y')}" : nil

    {
      id: allowance.id,
      allowance_type: allowance.allowance_type,
      description: allowance.description,
      amount: allowance.amount,
      cost_code: allowance.cost_code,
      class_code: class_code,
      created_at: allowance.created_at,
      updated_at: allowance.updated_at
    }
  end

  def recalculate_employee
    @payroll_employee.recalculate!
    @payroll_employee.payroll_line_item&.populate_line_item_data!
    @payroll_employee.payroll_line_item&.save!
  end
end
