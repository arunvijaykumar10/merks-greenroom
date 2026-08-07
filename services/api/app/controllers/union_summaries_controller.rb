class UnionSummariesController < ApplicationController
  before_action :set_company
  before_action :set_payroll_run
  before_action :authorize_payroll_run!

  def show
    summary = PayrollSummary.find_by(payroll_run: @payroll_run)
    raise ActiveRecord::RecordNotFound, "Summary not generated for payroll run #{@payroll_run.id}" if summary.nil?

    render json: UnionSummaryReportService.new(payroll_run: @payroll_run,
                                               payroll_summary_data: summary.summary_data).call
  end

  def update
    union_id = params[:union_association_id] || params[:union_id]
    status = params[:status]

    if valid_status?(status)
      update_union_line_item_status(union_id, status)

      render json: { success: true, status: status }
    else
      render json: { error: 'Invalid status' }, status: :unprocessable_content
    end
  end

  private

  def set_company
    company_id = Integer(params[:company_id])
    @company = policy_scope(Company).find(company_id)
  end

  def set_payroll_run
    payroll_run_id = Integer(params[:payroll_run_id])
    @payroll_run = @company.payroll_runs
                           .includes(payroll_union_line_items: { payee: [:payable] })
                           .find(payroll_run_id)
  end

  def authorize_payroll_run!
    authorize @payroll_run, :show?
  end

  def valid_status?(status)
    PayrollStatuses::VALID_STATUSES.include?(status)
  end

  def update_union_line_item_status(union_id, status)
    PayrollUnionLineItem.where(
      payroll_run: @payroll_run,
      union_association_id: union_id
    ).find_each do |item|
      item.union_data['status'] = status
      item.save!
    end
  end
end
