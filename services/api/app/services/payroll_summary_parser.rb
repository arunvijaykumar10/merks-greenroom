class PayrollSummaryParser
  PAYROLL_LINE_ITEMS_ID = 'payroll_line_items.id'.freeze

  def initialize(company)
    @company = company
  end

  # ---------------------------------------------------------------------------
  # Data Fetching
  # ---------------------------------------------------------------------------

  def fetch_report_data(start_date, end_date)
    report_start_date = Date.parse(start_date)
    report_end_date = Date.parse(end_date)

    payroll_runs = @company.payroll_runs.select do |payroll_run|
      %w[paid partially_paid].include?(payroll_run.status) &&
        payroll_run.period_start <= report_end_date &&
        payroll_run.period_end >= report_start_date
    end

    Rails.logger.info "Filtered payroll runs: #{payroll_runs.map(&:id)}"

    payroll_summaries = if payroll_runs.empty?
                          []
                        else
                          PayrollSummary.where(payroll_run: payroll_runs).includes(:payroll_run)
                        end

    [report_start_date, report_end_date, payroll_runs, payroll_summaries]
  end

  def fetch_payroll_summaries_by_date(start_date, end_date)
    runs = @company.payroll_runs.includes(:payroll_summary)

    filtered = runs.select do |run|
      %w[paid partially_paid].include?(run.status) &&
        run.payroll_summary &&
        run.period_start >= start_date &&
        run.period_end   <= end_date
    end

    summaries = filtered.map do |run|
      {
        id: run.payroll_summary.id,
        period_start: run.period_start,
        period_end: run.period_end,
        status: run.status,
        payroll_type: run.payroll_type,
        created_at: run.created_at,
        summary_data: run.payroll_summary.summary_data
      }
    end

    summaries.sort_by { |s| s[:period_start] }
  end

  # ---------------------------------------------------------------------------
  # Summary Building
  # ---------------------------------------------------------------------------

  def build_consolidated_summary(payroll_summaries)
    consolidated = payroll_summaries.each_with_object({}) do |summary, acc|
      summary_data = summary.summary_data['summary'] || {}

      %w[employees vendors contractors].each do |type|
        next if summary_data[type].blank?

        acc[type] ||= {}
        merge_summary_data(acc[type], summary_data[type])
      end
    end

    consolidated[:total_net_pay] = %w[employees vendors contractors].sum { |type| safe_float(consolidated.dig(type, :net_pay)) }
    consolidated
  end

  def build_report_period(start_date, end_date, payroll_runs)
    {
      start_date: start_date,
      end_date: end_date,
      payroll_runs_count: payroll_runs.count
    }
  end

  # ---------------------------------------------------------------------------
  # Line Items Processing
  # ---------------------------------------------------------------------------

  def fetch_line_items(payroll_runs)
    ids = payroll_runs.flat_map do |pr|
      [
        pr.payroll_employees.joins(:payroll_line_items).pluck(PAYROLL_LINE_ITEMS_ID),
        pr.payroll_third_parties.joins(:payroll_line_items).pluck(PAYROLL_LINE_ITEMS_ID),
        pr.payroll_one_time_payees.joins(:payroll_line_items).pluck(PAYROLL_LINE_ITEMS_ID)
      ]
    end.flatten

    PayrollLineItem.where(id: ids).where.not(line_item_data: {})
  end

  def build_detailed_line_item(item)
    data = item.line_item_data
    result = {
      'line_item_id' => item.id,
      'payee_details' => extract_payrollable_details(item.payrollable, data),
      'net_pay' => safe_float(data['net_pay'])
    }

    %w[wages deductions additions reimbursements taxes employer_fringe].each do |key|
      result[key] = data[key] || {}
    end

    result
  end

  # ---------------------------------------------------------------------------
  # Payroll History Helpers
  # ---------------------------------------------------------------------------

  def calculate_payroll_totals(summary_data)
    employees, vendors, contractors = %w[employees vendors contractors].map { |type| summary_data.dig('summary', type) || {} }

    {
      gross_wages: safe_float(employees.dig('wages', 'total')),
      deductions: safe_float(employees.dig('deductions', 'total')),
      taxes: safe_float(employees.dig('taxes', 'total')),
      net_pay: safe_float(employees['net_pay']) + safe_float(vendors.dig('items', 'total')) + safe_float(contractors.dig('items', 'total')),
      checks_count: calculate_checks_count(summary_data)
    }
  end

  # ---------------------------------------------------------------------------
  # Payee Analysis
  # ---------------------------------------------------------------------------

  def calculate_paid_months(payee)
    summaries = PayrollSummary.joins(:payroll_run).where(payroll_runs: { created_at: 1.year.ago.. })

    filtered_summaries = summaries.select do |summary|
      summary.summary_data['department_totals']&.any? do |dept|
        dept['payroll_line_items']&.values&.flatten&.any? { |item| item['payee_id'] == payee.id }
      end
    end

    filtered_summaries.group_by { |summary| summary.payroll_run.created_at.strftime('%B %Y') }
                      .map do |month, month_summaries|
                        total_amount = month_summaries.sum do |summary|
                          summary.summary_data['department_totals']&.sum do |dept|
                            dept['payroll_line_items']&.values&.flatten
                                                      &.select { |item| item['payee_id'] == payee.id }
                                                      &.sum { |item| (item['net_pay'] || 0).to_f } || 0
                          end || 0
                        end
                        { month: month, amount: total_amount }
                      end
  end

  def calculate_year_summary(payee)
    paid_months = calculate_paid_months(payee)
    {
      total_amount: paid_months.sum { |m| m[:amount] },
      total_months: paid_months.count
    }
  end

  def calculate_checks_count(summary_data)
    count = 0

    summary_data['department_totals']&.each do |dept|
      dept['payroll_line_items']&.each_value do |line_items|
        line_items.each do |item|
          payee_id = item['payee_id']
          if payee_id && payee_has_check_payment(payee_id)
            count += 1
          end
        end
      end
    end

    count
  end

  def payee_has_check_payment(payee_id)
    payee = Payee.find_by(id: payee_id)
    payee&.payment_config&.payment_method == 'check'
  end

  # ---------------------------------------------------------------------------
  # Union Reports
  # ---------------------------------------------------------------------------

  def build_union_reports(payroll_runs, payroll_summaries)
    payroll_runs.flat_map do |payroll_run|
      summary = payroll_summaries.find { |s| s.payroll_run_id == payroll_run.id }
      next unless summary

      service = UnionSummaryReportService.new(
        payroll_run: payroll_run,
        payroll_summary_data: summary.summary_data
      )

      union_data = service.call.dig(:data, :union_summary)
      next unless union_data

      union_data.flat_map do |union_summary|
        union = union_summary[:union]
        next unless union && union[:job_titles]

        union[:job_titles].flat_map do |job|
          job[:employees].map do |emp|
            {
              week_ending: payroll_run.period_end,
              check_date: payroll_run.pay_date,
              union_paid: emp[:gross_salary],
              payroll_id: payroll_run.id,
              union_name: union[:name],
              payee_name: emp[:name],
              job_title: job[:title],
              breakdown: emp[:breakdown]
            }
          end
        end
      end
    end.compact
  end

  # ---------------------------------------------------------------------------
  # Overall Summary Methods
  # ---------------------------------------------------------------------------

  def generate_overall_summary(payroll_run, payroll_summary_data = nil)
    service = OverallSummaryService.new(payroll_run, payroll_summary_data)
    service.generate_summary
  end

  def build_overall_summary_for_run(payroll_run)
    summary = PayrollSummary.find_by(payroll_run: payroll_run)
    return nil unless summary

    generate_overall_summary(payroll_run, summary.summary_data)
  end

  private

  # ---------------------------------------------------------------------------
  # Payrollable Details Extraction
  # ---------------------------------------------------------------------------

  def extract_payrollable_details(payrollable, data)
    base = {
      'first_name' => data['first_name'],
      'last_name' => data['last_name'],
      'email' => data['email'],
      'type' => data['payee_type'],
      'job_title' => nil,
      'union' => data['department'],
      'department' => data['department'],
      'work_state' => data['work_state'],
      'residential_state' => data['residential_state'],
      'tax_id' => data['ssn'] || data['ein']
    }

    return base if payrollable.blank?

    enrich_with_payrollable_details(base, payrollable)
  end

  def enrich_with_payrollable_details(base, payrollable)
    if payrollable.is_a?(PayrollEmployee)
      enrich_employee_details(base, payrollable)
    elsif payrollable.is_a?(PayrollOneTimePayee)
      base['email'] ||= payrollable.email
      base['residential_state'] ||= payrollable.addresses.primary.first&.state
    end

    base
  end

  def enrich_employee_details(base, payrollable)
    payee = payrollable.payee
    return base unless payee

    job_title = payee&.internal_payee_engagement&.payee_union_config&.job_title
    base['job_title'] = { 'name' => job_title.name } if job_title

    profile = case payee.payable_type
              when 'CompanyMember'
                payee.payable&.profile
              when 'ExternalCompanyMember'
                payee.payable&.user_profile
              else
                nil
              end

    populate_from_profile(base, profile) if profile

    base['work_state'] ||= payee.work_location&.address&.state
    base
  end

  def populate_from_profile(base, profile)
    return unless profile

    base['email'] ||= profile.email
    base['residential_state'] ||= profile.addresses.primary.first&.state
  end

  # ---------------------------------------------------------------------------
  # Data Merging Helpers
  # ---------------------------------------------------------------------------

  def merge_summary_data(target, source)
    target[:count] = (target[:count] || 0) + (source['count'] || 0)

    %w[wages deductions additions reimbursements taxes employer_fringe net_pay items].each do |key|
      next if source[key].blank?

      if key == 'net_pay'
        target[key.to_sym] = (target[key.to_sym] || 0) + safe_float(source[key])
      elsif source[key].is_a?(Hash)
        target[key.to_sym] ||= {}
        merge_nested_data(target[key.to_sym], source[key])
      end
    end
  end

  def merge_nested_data(target, source)
    target[:total] = (target[:total] || 0) + safe_float(source['total'])

    return if source['breakdowns'].blank?

    target[:breakdowns] ||= []
    target[:breakdowns].concat(source['breakdowns'])
  end

  def safe_float(value)
    value.to_f
  end
end
