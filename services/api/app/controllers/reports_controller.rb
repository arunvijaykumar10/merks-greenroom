class ReportsController < ApplicationController
  include SecureParams

  PAYROLL_LINE_ITEMS_ID = 'payroll_line_items.id'.freeze
  NO_PAYROLL_RUNS_MESSAGE = 'No payroll runs found with paid or partially paid status for the specified date range'.freeze
  PAYROLL_REGISTER_TYPE = 'payroll-register'.freeze

  before_action :set_company, except: [:all_companies_reports]

  def consolidated
    result = safely_fetch_report_data
    return unless result

    report_start_date, report_end_date, payroll_runs, payroll_summaries = result

    return no_payroll_runs_response if payroll_runs.empty?

    parser = PayrollSummaryParser.new(@company)
    consolidated_summary = parser.build_consolidated_summary(payroll_summaries)

    # Calculate totals for report period
    total_gross_wages = consolidated_summary.dig('employees', :wages, :total) || 0
    employees_net = consolidated_summary.dig('employees', :net_pay) || 0
    vendors_net = consolidated_summary.dig('vendors', :items, :total) || 0
    contractors_net = consolidated_summary.dig('contractors', :items, :total) || 0
    total_net_pay = employees_net + vendors_net + contractors_net

    consolidated_summary.delete(:total_net_pay)

    render json: {
      report_period: parser.build_report_period(report_start_date, report_end_date, payroll_runs).merge({
                                                                                                          total_gross_wages: total_gross_wages,
                                                                                                          total_net_pay: total_net_pay
                                                                                                        }),
      summary: consolidated_summary
    }
  end

  def line_items
    result = safely_fetch_report_data
    return unless result

    report_start_date, report_end_date, payroll_runs, = result

    return no_payroll_runs_response if payroll_runs.empty?

    parser = PayrollSummaryParser.new(@company)
    line_items = parser.fetch_line_items(payroll_runs)
    detailed_items = line_items.map { |item| parser.build_detailed_line_item(item) }

    render json: {
      report_period: parser.build_report_period(report_start_date, report_end_date, payroll_runs).merge({
                                                                                                          line_items_count: detailed_items.count
                                                                                                        }),
      line_items: detailed_items
    }
  end

  def union_reports
    result = safely_fetch_report_data
    return unless result

    report_start_date, report_end_date, payroll_runs, payroll_summaries = result

    return no_payroll_runs_response if payroll_runs.empty?

    parser = PayrollSummaryParser.new(@company)
    union_reports = parser.build_union_reports(payroll_runs, payroll_summaries)

    render json: {
      report_period: parser.build_report_period(report_start_date, report_end_date, payroll_runs).merge({
                                                                                                          union_reports_count: union_reports.count
                                                                                                        }),
      union_reports: union_reports
    }
  end

  def payroll_runs
    authorize @company, :show?
    require_report_dates!

    start_date = Date.parse(params[:report_start_date])
    end_date = Date.parse(params[:report_end_date])

    parser = PayrollSummaryParser.new(@company)
    runs = parser.fetch_payroll_summaries_by_date(start_date, end_date)

    render json: {
      payroll_runs: runs.map do |run|
        {
          id: run[:id],
          start_date: run[:period_start],
          end_date: run[:period_end],
          status: run[:status],
          payroll_type: run[:payroll_type],
          created_at: run[:created_at]
        }
      end
    }
  rescue ArgumentError => e
    render json: { error: e.message }, status: :bad_request
  end

  def all_companies_reports
    skip_authorization

    companies_with_reports = Company.joins(:generated_reports)
                                    .select('companies.id, companies.name, COUNT(generated_reports.id) as reports_count')
                                    .where(generated_reports: { status: 'completed' })
                                    .group('companies.id, companies.name')
                                    .order('companies.name')

    render json: {
      companies: companies_with_reports.map do |company|
        {
          id: company.id,
          name: company.name,
          reports_count: company.reports_count
        }
      end
    }
  end

  def company_taxes
    authorize @company, :show?

    year_from = params[:year_from]&.to_i || (Date.current.year - 1)
    year_to = params[:year_to]&.to_i || Date.current.year
    tax_type = params[:type]
    period = params[:period]

    # Mock data for company taxes - replace with actual tax filings
    tax_reports = [
      {
        id: 1,
        filing_date: '2024-04-15',
        type: 'Federal',
        period: 'Q1 2024',
        form: '941',
        status: 'Filed'
      },
      {
        id: 2,
        filing_date: '2024-04-30',
        type: 'NY',
        period: 'Q1 2024',
        form: 'NYS-45',
        status: 'Filed'
      }
    ]

    # Apply filters
    filtered_reports = tax_reports.select do |report|
      year_match = report[:period].include?(year_from.to_s) || report[:period].include?(year_to.to_s)
      type_match = tax_type.blank? || report[:type] == tax_type
      period_match = period.blank? || report[:period].include?(period)

      year_match && type_match && period_match
    end

    render json: {
      tax_reports: filtered_reports
    }
  end

  private

  def set_company
    company_id = validate_and_convert_id(:company_id)
    return unless company_id

    @company = Company.find(company_id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def safely_fetch_report_data
    authorize @company, :show?
    require_report_dates!

    parser = PayrollSummaryParser.new(@company)
    parser.fetch_report_data(params[:report_start_date], params[:report_end_date])
  rescue ArgumentError => e
    render json: { error: e.message }, status: :bad_request
    nil
  end

  def no_payroll_runs_response
    render json: { message: NO_PAYROLL_RUNS_MESSAGE }, status: :ok
  end

  def require_report_dates!
    return if params[:report_start_date].present? && params[:report_end_date].present?

    raise ArgumentError, 'Missing required parameters: report_start_date and report_end_date'
  end
end
