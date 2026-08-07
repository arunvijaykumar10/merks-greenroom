class PayrollReimbursementsController < ApplicationController
  include SecureParams

  before_action :set_company
  before_action :set_payroll_run
  before_action :set_reimbursable
  before_action :set_payroll_reimbursement, only: %i[show update destroy]

  # amazonq-ignore-next-line CWE-352: API controller with JWT authentication - CSRF not applicable
  skip_before_action :verify_authenticity_token

  def index
    authorize PayrollReimbursement
    @payroll_reimbursements = @reimbursable.payroll_reimbursements
    render json: @payroll_reimbursements.map { |r| reimbursement_json(r) }
  end

  def show
    authorize @payroll_reimbursement
    render json: reimbursement_json(@payroll_reimbursement)
  end

  def create
    @payroll_reimbursement = @reimbursable.payroll_reimbursements.build(payroll_reimbursement_params)

    # Set payroll_line_item if reimbursable is PayrollEmployee
    if @reimbursable.is_a?(PayrollEmployee)
      @payroll_reimbursement.payroll_line_item = @reimbursable.payroll_line_item
    elsif @reimbursable.is_a?(PayrollThirdParty)
      @payroll_reimbursement.payroll_line_item = @reimbursable.payroll_line_items.first
    end

    authorize @payroll_reimbursement

    if @payroll_reimbursement.save
      render json: reimbursement_json(@payroll_reimbursement), status: :created
    else
      render json: { error: 'Failed to process reimbursement' }, status: :unprocessable_content
    end
  end

  def update
    authorize @payroll_reimbursement
    if @payroll_reimbursement.update(payroll_reimbursement_params)
      render json: reimbursement_json(@payroll_reimbursement)
    else
      render json: { error: 'Failed to update reimbursement' }, status: :unprocessable_content
    end
  end

  def destroy
    authorize @payroll_reimbursement
    @payroll_reimbursement.destroy
    head :no_content
  end

  def bulk
    authorize PayrollReimbursement
    results = { created: [], updated: [], deleted: [], errors: [] }

    (params[:create] || []).each do |item_params|
      reimbursement = @reimbursable.payroll_reimbursements.build(item_params.permit(:reimbursement_type, :description,
                                                                                    :amount, :cost_code, :class_code, :document))
      if @reimbursable.is_a?(PayrollEmployee)
        reimbursement.payroll_line_item = @reimbursable.payroll_line_items.first
      elsif @reimbursable.is_a?(PayrollThirdParty)
        reimbursement.payroll_line_item = @reimbursable.payroll_line_items.first
      end
      if reimbursement.save
        results[:created] << { id: reimbursement.id }
      else
        results[:errors] << reimbursement.errors.full_messages.join(', ')
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:update] || []).each do |item_params|
      reimbursement = @reimbursable.payroll_reimbursements.find(item_params[:id])
      if reimbursement.update(item_params.except(:id).permit(:reimbursement_type, :description, :amount, :cost_code,
                                                             :class_code, :document))
        results[:updated] << { id: reimbursement.id }
      else
        results[:errors] << reimbursement.errors.full_messages.join(', ')
      end
    rescue StandardError => e
      results[:errors] << e.message
    end

    (params[:delete] || []).each do |item_id|
      reimbursement = @reimbursable.payroll_reimbursements.find(item_id)
      reimbursement.destroy
      results[:deleted] << item_id
    rescue StandardError => e
      results[:errors] << e.message
    end
    recalculate_employee if results[:created].any? || results[:updated].any? || results[:deleted].any?

    status = results[:errors].empty? ? 'success' : 'partial_success'
    http_status = results[:errors].empty? ? :ok : :unprocessable_entity
    render json: { status: status, message: 'Bulk operations completed', data: results }, status: http_status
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

  def set_reimbursable
    if params[:payroll_employee_id]
      id = validate_and_convert_id(:payroll_employee_id)
      return unless id

      @reimbursable = @payroll_run.payroll_employees.find(id)
    elsif params[:third_party_id]
      id = validate_and_convert_id(:third_party_id)
      return unless id

      @reimbursable = @payroll_run.payroll_third_parties.find(id)
    else
      render json: { status: 'error', message: 'Employee or third party ID is required' }, status: :bad_request
      nil
    end
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def set_payroll_reimbursement
    id = validate_and_convert_id(:id)
    return unless id

    @payroll_reimbursement = @reimbursable.payroll_reimbursements.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def payroll_reimbursement_params
    params.expect(payroll_reimbursement: %i[reimbursement_type description amount cost_code class_code
                                            document])
  end

  def reimbursement_json(reimbursement)
    period_end = @payroll_run.period_end
    class_code = period_end ? "w/e #{period_end.strftime('%d/%m/%y')}" : nil

    {
      id: reimbursement.id,
      reimbursement_type: reimbursement.reimbursement_type,
      description: reimbursement.description,
      amount: reimbursement.amount,
      cost_code: reimbursement.cost_code,
      class_code: class_code,
      document_url: reimbursement.document.attached? ? url_for(reimbursement.document) : nil,
      created_at: reimbursement.created_at,
      updated_at: reimbursement.updated_at
    }
  end

  def recalculate_employee
    return unless @reimbursable.respond_to?(:recalculate!)

    @reimbursable.recalculate!
    @reimbursable.payroll_line_item&.populate_line_item_data!
    @reimbursable.payroll_line_item&.save!
  end
end
