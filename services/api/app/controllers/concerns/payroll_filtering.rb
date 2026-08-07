module PayrollFiltering
  extend ActiveSupport::Concern
  include LogSanitization

  private

  def apply_payroll_filters(companies_query)
    companies_query = apply_company_name_filter(companies_query)
    companies_query = apply_status_filter(companies_query)
    apply_frequency_filter(companies_query)
  end

  def apply_company_name_filter(companies_query)
    return companies_query if params.dig(:q, :company_name_cont).blank?

    search_term = sanitize_search_term(params[:q][:company_name_cont])
    search_term = ActiveRecord::Base.sanitize_sql_like(search_term)
    companies_query.where('LOWER(companies.name) LIKE ?', "%#{search_term.downcase}%")
  end

  def apply_status_filter(companies_query)
    return companies_query if params.dig(:q, :status_eq).blank?
    return companies_query if companies_query.to_sql.include?('payroll_runs.status')

    status = sanitize_for_log(params[:q][:status_eq].to_s.strip)
    companies_query.joins(:payroll_runs).where(payroll_runs: { status: status }).distinct
  end

  def apply_frequency_filter(companies_query)
    return companies_query if params.dig(:q, :frequency_eq).blank?

    frequency = sanitize_for_log(params[:q][:frequency_eq].to_s.strip)
    companies_query.joins(:payroll_runs).where(payroll_runs: { frequency: frequency }).distinct
  end

  def sanitize_search_term(term)
    return '' if term.blank?

    sanitize_for_log(term.to_s.strip.first(50))
  end
end
