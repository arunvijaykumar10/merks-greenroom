class OverallSummariesController < ApplicationController
  include SecureParams

  before_action :set_company
  before_action :set_payroll_run

  def show
    authorize @payroll_run, :show?

    parser = PayrollSummaryParser.new(@company)
    summary_data = parser.build_overall_summary_for_run(@payroll_run)

    raise ActiveRecord::RecordNotFound, "Summary not generated for payroll run #{@payroll_run.id}" if summary_data.nil?

    render json: summary_data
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
end
