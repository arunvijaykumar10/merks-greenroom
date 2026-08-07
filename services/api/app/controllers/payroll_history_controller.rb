class PayrollHistoryController < ApplicationController
  include SecureParams
  include LogSanitization
  include Pagy::Backend

  before_action :set_company, except: [:all_payroll_runs]

  def index
    authorize @company, :show?

    @q = @company.payroll_runs.includes(:payroll_summary).ransack(sanitized_ransack_params)
    payroll_runs = @q.result.order(created_at: :desc)

    render json: payroll_runs.map { |run| build_payroll_history_item(run) }
  end

  def all_payroll_runs
    authorize :payroll_history, :all_payroll_runs?

    ransack_params = build_ransack_params
    frequency_filter, status_filter = extract_filters(ransack_params)

    companies_base = Company.kept.joins(:payroll_runs).where.not(payroll_runs: { status: 'draft' })
    companies_base = apply_filters(companies_base, frequency_filter, status_filter)

    @q = companies_base.ransack(ransack_params)
    companies_query = @q.result.select('DISTINCT companies.*')

    @pagy, companies_with_payrolls = pagy(
      companies_query.includes(payroll_runs: :payroll_summary),
      limit: sanitized_limit
    )

    status_counts = calculate_status_counts(frequency_filter)

    render json: {
      data: companies_with_payrolls.map { |company| build_company_payroll_history(company) },
      pagination: {
        current_page: @pagy.page,
        total_pages: @pagy.pages,
        total: @pagy.count,
        limit: @pagy.limit,
        has_next: @pagy.next.present?,
        has_prev: @pagy.prev.present?,
        tab_counts: status_counts
      }
    }
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = policy_scope(Company).find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def build_payroll_history_item(payroll_run)
    summary_data = payroll_run.payroll_summary&.summary_data || {}
    parser = PayrollSummaryParser.new(@company)
    totals = parser.calculate_payroll_totals(summary_data)

    result = payroll_run.as_json
    result['total_gross_wages'] = totals[:gross_wages].to_s
    result['total_deductions'] = totals[:deductions].to_s
    result['total_taxes'] = totals[:taxes].to_s
    result['total_net_pay'] = totals[:net_pay].to_s
    result['checks_count'] = totals[:checks_count]
    result['line_items'] = summary_data
    result
  end

  def build_company_payroll_history(company)
    parser = PayrollSummaryParser.new(company)
    payroll_runs = company.payroll_runs.kept.where.not(status: 'draft').includes(:payroll_summary).order(created_at: :desc)
    payroll_runs = apply_payroll_filters(payroll_runs)

    {
      company: {
        id: company.id,
        name: sanitize_output(company.name),
        fein: sanitize_output(company.fein)
      },
      payroll_runs: payroll_runs.map do |run|
        summary_data = run.payroll_summary&.summary_data || {}
        totals = parser.calculate_payroll_totals(summary_data)

        result = run.as_json
        result['total_gross_wages'] = totals[:gross_wages].to_s
        result['total_deductions'] = totals[:deductions].to_s
        result['total_taxes'] = totals[:taxes].to_s
        result['total_net_pay'] = totals[:net_pay].to_s
        result['checks_count'] = totals[:checks_count]
        result['line_items'] = summary_data
        result
      end
    }
  end

  def sanitized_ransack_params
    return {} unless params[:q].is_a?(ActionController::Parameters)

    allowed_keys = %w[name_cont fein_cont s m company_name_cont]
    params[:q].permit(allowed_keys)
  end

  def build_ransack_params
    ransack_params = sanitized_ransack_params.dup

    if ransack_params[:company_name_cont].present?
      ransack_params[:name_cont] = ransack_params.delete(:company_name_cont)
    end

    if params[:search].present? && params[:search].strip.length.positive?
      search_term = sanitize_search_term(params[:search].strip)
      ransack_params[:name_cont] = search_term
      ransack_params[:m] = 'or'
      ransack_params[:fein_cont] = search_term
    end

    if params[:sort_by].present? && params[:sort_direction].present?
      sort_key = sanitize_sort_key(params[:sort_by])
      sort_direction = sanitize_sort_direction(params[:sort_direction])
      ransack_params[:s] = "#{sort_key} #{sort_direction}"
    end

    if params[:status].present? && params[:status] != 'all'
      ransack_params[:status_eq] = sanitize_status(params[:status])
    end

    ransack_params
  end

  def extract_filters(ransack_params)
    frequency_filter = ransack_params.delete(:frequency_eq) if ransack_params[:frequency_eq].present?
    status_filter = ransack_params.delete(:status_eq) if ransack_params[:status_eq].present?
    [frequency_filter, status_filter]
  end

  def apply_filters(companies_base, frequency_filter, status_filter)
    companies_base = companies_base.where(payroll_runs: { frequency: frequency_filter }) if frequency_filter.present?
    companies_base = companies_base.where(payroll_runs: { status: status_filter }) if status_filter.present?
    companies_base
  end

  def apply_payroll_filters(payroll_runs)
    frequency = params[:q]&.dig(:frequency_eq)
    status = params[:status].present? && params[:status] != 'all' ? sanitize_status(params[:status]) : params[:q]&.dig(:status_eq)

    payroll_runs = payroll_runs.where(frequency: frequency) if frequency.present?
    payroll_runs = payroll_runs.where(status: status) if status.present?
    payroll_runs
  end

  def sanitize_search_term(term)
    term.gsub(/[^\w\s-]/, '')
  end

  def sanitize_sort_key(sort_by)
    case sort_by
    when 'company_name' then 'name'
    when 'payroll_run_id' then 'payroll_runs_id'
    when 'period_start' then 'payroll_runs_period_start'
    when 'name', 'created_at', 'updated_at' then sort_by
    else 'created_at'
    end
  end

  def sanitize_sort_direction(direction)
    %w[asc desc].include?(direction.downcase) ? direction.downcase : 'desc'
  end

  def sanitized_limit
    limit = params[:limit]&.to_i || 25
    limit.clamp(1, 100)
  end

  def sanitize_output(value)
    return '' if value.blank?

    ERB::Util.html_escape(value.to_s)
  end

  def sanitize_status(status)
    allowed_statuses = %w[pending processing partially_paid paid]
    allowed_statuses.include?(status) ? status : nil
  end

  def calculate_status_counts(frequency_filter = nil)
    companies_base = Company.kept.joins(:payroll_runs)
    companies_base = companies_base.where(payroll_runs: { frequency: frequency_filter }) if frequency_filter.present?

    company_ids = companies_base.select('DISTINCT companies.id').ids
    payroll_runs = PayrollRun.where(company_id: company_ids).where.not(status: 'draft')

    payroll_runs = payroll_runs.where(frequency: frequency_filter) if frequency_filter.present?

    status_counts = payroll_runs.group(:status).count
    total_payrolls = payroll_runs.count

    {
      all: total_payrolls,
      pending: status_counts['pending'] || 0,
      approved: status_counts['processing'] || 0,
      partially_paid: status_counts['partially_paid'] || 0,
      completed: status_counts['paid'] || 0
    }
  end
end
