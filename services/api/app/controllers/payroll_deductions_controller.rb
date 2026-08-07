class PayrollDeductionsController < ApplicationController
  include BulkOperations
  include SecureParams

  before_action :set_company
  before_action :set_payroll_run
  before_action :set_payroll_line_item
  before_action :set_payroll_deduction, only: %i[show update destroy]

  def index
    authorize @payroll_line_item, :show?
    @deductions = @payroll_line_item.payrollable.payroll_deductions.order(:deduction_category, :deduction_type)
  end

  def show
    authorize @deduction
  end

  def create
    @deduction = @payroll_line_item.payrollable.payroll_deductions.build(deduction_params)
    @deduction.payroll_line_item = @payroll_line_item
    authorize @deduction

    if @deduction.save
      @payroll_line_item.payrollable.recalculate! unless %w[agent_fee manager_fee].include?(@deduction.deduction_type)
      render :show, status: :created
    else
      render json: { status: 'error', errors: @deduction.errors.full_messages }, status: :unprocessable_content
    end
  end

  def update
    authorize @deduction

    if @deduction.update(deduction_params)
      @payroll_line_item.payrollable.recalculate! unless %w[agent_fee manager_fee].include?(@deduction.deduction_type)
      render :show
    else
      render json: { status: 'error', errors: @deduction.errors.full_messages }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @deduction
    deduction_type = @deduction.deduction_type
    @deduction.destroy
    @payroll_line_item.payrollable.recalculate! unless %w[agent_fee manager_fee].include?(deduction_type)
    head :no_content
  end

  def bulk
    authorize @payroll_line_item, :update?

    results = { created: [], updated: [], deleted: [], errors: [] }

    process_deduction_creates(params[:create], results) if params[:create]
    process_deduction_updates(params[:update], results) if params[:update]
    process_deduction_deletes(params[:delete], results) if params[:delete]

    recalculate_employee if results[:created].any? || results[:updated].any? || results[:deleted].any?
    render_bulk_response(results)
  rescue StandardError => e
    render json: { status: 'error', message: e.message }, status: :unprocessable_content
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
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_payroll_deduction
    id = validate_and_convert_id(:id)
    return unless id

    @deduction = @payroll_line_item.payrollable.payroll_deductions.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def deduction_params
    params.expect(payroll_deduction: %i[deduction_category deduction_type rate units amount
                                        class_code is_catch_up source])
  end

  def process_deduction_creates(create_params, results)
    (create_params || []).each do |deduction_data|
      deduction = @payroll_line_item.payrollable.payroll_deductions.build(deduction_data.permit(:deduction_category,
                                                                                                :deduction_type, :rate, :units, :amount, :class_code, :is_catch_up, :source))
      deduction.payroll_line_item = @payroll_line_item
      deduction.source = 'custom' if deduction.source.blank?

      if deduction.save
        results[:created] << { id: deduction.id }
      else
        results[:errors] << deduction.errors.full_messages
      end
    end
  end

  def process_deduction_updates(update_params, results)
    (update_params || []).each do |deduction_data|
      deduction = @payroll_line_item.payrollable.payroll_deductions.find_by(id: deduction_data[:id])

      if deduction&.update(deduction_data.permit(:deduction_category, :deduction_type, :rate, :units,
                                                 :amount, :class_code, :is_catch_up, :source))
        results[:updated] << { id: deduction.id }
      else
        results[:errors] << (deduction&.errors&.full_messages || ['Deduction not found'])
      end
    end
  end

  def process_deduction_deletes(delete_params, results)
    (delete_params || []).each do |deduction_id|
      deduction = @payroll_line_item.payrollable.payroll_deductions.find_by(id: deduction_id)

      if deduction
        if deduction.destroy
          results[:deleted] << deduction_id
        else
          results[:errors] << (deduction.errors.full_messages.first || 'Cannot delete deduction')
        end
      else
        results[:errors] << "Deduction not found with ID: #{deduction_id}"
      end
    end
  end

  def recalculate_employee
    @payroll_employee.recalculate!
    @payroll_employee.payroll_line_item&.populate_line_item_data!
    @payroll_employee.payroll_line_item&.save!
  end
end
