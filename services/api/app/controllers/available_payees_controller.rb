class AvailablePayeesController < ApplicationController
  before_action :set_company
  before_action :set_payroll_run

  def employees
    render_available_payees(
      @payroll_run.payroll_employees.pluck(:payee_id),
      %w[employee loanout],
      'employees'
    )
  end

  def third_parties
    render_available_payees(
      @payroll_run.payroll_third_parties.pluck(:payee_id),
      %w[contractor vendor],
      'third_parties'
    )
  end

  def render_available_payees(existing_ids, payee_types, category)
    authorize Payee

    available_payees = @company.payees.kept
                               .where(payee_type: payee_types)
                               .where.not(id: existing_ids)
                               .includes(internal_payee_engagement: [:payee_pay_rates,
                                                                     { payee_union_config: :job_title }])

    # Apply payroll type specific conditions
    if @payroll_run.payroll_type == 'off_cycle'
      paid_payee_ids = get_paid_payee_ids(category)
      available_payees = available_payees.where.not(id: paid_payee_ids) if paid_payee_ids&.any?
    end

    render json: {
      status: 'success',
      data: {
        available_payees: format_payees(available_payees)
      }
    }
  end

  private

  def get_paid_payee_ids(category)
    base_query = @company.payroll_runs
                         .where(payroll_type: %w[regular off_cycle])
                         .where(period_start: @payroll_run.period_start, period_end: @payroll_run.period_end)
                         .where.not(id: @payroll_run.id)

    if category == 'employees'
      base_query.joins(:payroll_employees).pluck('payroll_employees.payee_id')
    elsif category == 'third_parties'
      base_query.joins(:payroll_third_parties).pluck('payroll_third_parties.payee_id')
    else
      []
    end
  end

  def format_payees(payees)
    payees.map do |payee|
      engagement = payee.internal_payee_engagement
      pay_rate = engagement&.payee_pay_rates&.find_by(classification: 'default')
      union_config = engagement&.payee_union_config
      job_title = union_config&.job_title&.name

      email = if payee.payable_type == 'CompanyMember'
                payee.payable&.profile&.email
              elsif payee.payable_type == 'ExternalCompanyMember'
                payee.payable&.business_profile&.email
              end

      {
        id: payee.id,
        full_name: payee.full_name,
        payee_type: payee.payee_type,
        job_title: job_title,
        email: email,
        onboarded: payee.onboarded,
        base_rate: pay_rate&.amount || 0,
        rate_period: pay_rate&.period || 'weekly'
      }
    end
  end

  def set_company
    unless params[:company_id].to_s.match?(/\A\d+\z/)
      render json: { error: 'Invalid company ID' }, status: :bad_request
      return
    end
    @company = policy_scope(Company).find(params[:company_id].to_i)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Company not found' }, status: :not_found
  end

  def set_payroll_run
    unless params[:payroll_run_id].to_s.match?(/\A\d+\z/)
      render json: { error: 'Invalid payroll run ID' }, status: :bad_request
      return
    end
    @payroll_run = @company.payroll_runs.find(params[:payroll_run_id].to_i)
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Payroll run not found' }, status: :not_found
  end
end
