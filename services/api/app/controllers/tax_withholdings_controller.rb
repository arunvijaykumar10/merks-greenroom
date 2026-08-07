class TaxWithholdingsController < ApplicationController
  include SecureParams

  before_action :set_payroll_run

  def index
    authorize TaxWithholding, :index?
    skip_policy_scope
    # Get all line items for this payroll run
    payroll_employee_ids = @payroll_run.payroll_employees.ids
    line_item_ids = PayrollLineItem.where(payrollable_type: 'PayrollEmployee',
                                          payrollable_id: payroll_employee_ids).ids

    tax_data = TaxWithholding.where(payroll_line_item_id: line_item_ids)
                             .pluck(:payroll_line_item_id, :jurisdiction, :tax_type, :amount)
                             .group_by(&:first)
                             .map do |line_item_id, withholdings|
                               breakdowns = withholdings.map do |_, jurisdiction, tax_type, amount|
                                 {
                                   jurisdiction: jurisdiction,
                                   tax_type: tax_type,
                                   amount: amount
                                 }
                               end

                               {
                                 line_item_id: line_item_id,
                                 total_tax: breakdowns.sum { |b| b[:amount] },
                                 tax_breakdowns: breakdowns
                               }
    end

    render json: tax_data
  end

  private

  def set_payroll_run
    payroll_run_id = validate_and_convert_id(:payroll_run_id)
    return unless payroll_run_id

    @payroll_run = Current.company.payroll_runs.find(payroll_run_id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end
end
