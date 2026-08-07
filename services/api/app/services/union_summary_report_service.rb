# amazonq-ignore-file CWE-352: Service object, not a controller - CSRF protection not applicable
class UnionSummaryReportService
  attr_reader :payroll_run

  NON_UNION_DEPTS = %w[Non-Union Contractors Vendors].freeze
  UNKNOWN_JOB_TITLE = 'Unknown'.freeze
  NON_UNION = 'Non-Union'.freeze
  PAYROLL_LINE_ITEM_ID = 'payroll_line_items.id'.freeze

  # === Initialize ===
  def initialize(payroll_run:, payroll_summary_data: nil)
    @payroll_run = payroll_run
    @payroll_summary_data = payroll_summary_data
  end

  # === Public Interface ===
  def call
    {
      data: {
        payroll_run: payroll_run_summary,
        union_summary: build_union_summaries
      }
    }
  end

  private

  # === Payroll Run Summary ===
  def payroll_run_summary
    {
      id: payroll_run.id,
      period_start: payroll_run.period_start.to_s,
      period_end: payroll_run.period_end.to_s,
      frequency: payroll_run.frequency,
      payday: payroll_run.pay_date.to_s,
      status: payroll_run.status
    }
  end

  # === Line Items ===
  def line_items
    @line_items ||= begin
      ids = payroll_run.payroll_employees.joins(:payroll_line_item).pluck(PAYROLL_LINE_ITEM_ID) +
            payroll_run.payroll_third_parties.joins(:payroll_line_item).pluck(PAYROLL_LINE_ITEM_ID) +
            payroll_run.payroll_one_time_payees.joins(:payroll_line_items).pluck(PAYROLL_LINE_ITEM_ID)
      PayrollLineItem.where(id: ids).where.not("line_item_data::text = '{}' OR line_item_data IS NULL")
    end
  end

  # === Union Summaries ===
  def build_union_summaries
    line_items
      .group_by { |item| classify_department(item) }
      .filter_map { |dept, items| build_union_summary_for(dept, items) }
  end

  def build_union_summary_for(dept, items)
    return if NON_UNION_DEPTS.include?(dept)

    union = Union.find_by(code: dept) || Union.find_by(name: dept)
    return unless union

    _parser, columns = report_columns_for(union)
    create_union_line_items(union, items, columns)

    {
      union: {
        id: union.id,
        name: union.name,
        code: union.code,
        status: union_status(union.id),
        columns: columns.map { |c| { key: c[:key].to_s, label: c[:label] } },
        totals: build_totals(items, columns, union_code: union.code),
        job_titles: build_job_titles(items, union.code, columns)
      }
    }
  end

  def classify_department(item)
    dept = item.line_item_data['department'].presence || NON_UNION
    return NON_UNION if dept == NON_UNION

    # amazonq-ignore-next-line CWE-352: Service object business logic, not a controller - CSRF not applicable
    if item.line_item_data['payee_type'].in?(%w[employee loanout])
      Union.find_by(name: dept)&.code || dept
    else
      NON_UNION
    end
  end

  # === Totals ===
  def build_totals(items, columns = [], union_code: nil)
    totals = {
      employees_count: items.size,
      wages_total: total_for(items) { |d| d.dig('wages', 'total').to_f },
      adjustments: total_for(items) { |d| d.dig('wages', 'salary_adjustments', 'total').to_f },
      vacation_pay: total_for(items) { |d| salary_adjustment_amount(d, 'Vacation Pay') },
      net_pay_total: total_for(items) { |d| d['net_pay'].to_f }
    }

    columns.each do |col|
      case col[:source]
      when :deduction
        totals[col[:key]] = total_for(items) { |d| deduction_amount(d, col[:category]) }
      when :employer_fringe
        totals[col[:key]] = total_for(items) { |d| employer_fringe_amount(d, col[:category]) }
      when :salary_adjustment
        totals[col[:key]] = total_for(items) { |d| salary_adjustment_amount(d, col[:category]) }
      when :meta
        totals[col[:key]] = nil
      end
    end

    totals
  end

  def total_for(items)
    items.sum { |i| yield(i.line_item_data) }
  end

  # === Deductions & Employer Fringes ===
  def deduction_amount(data, category)
    find_amount(data, 'deductions', category)
  end

  def employer_fringe_amount(data, category)
    find_amount(data, 'employer_fringe', category)
  end

  def salary_adjustment_amount(data, category)
    breakdowns = data.dig('wages', 'salary_adjustments', 'breakdowns') || []
    entry = breakdowns.find { |e| e['category']&.casecmp(category) == 0 }
    entry ? entry['amount'].to_f : 0.0
  end

  def find_amount(data, group_key, category)
    breakdowns = data.dig(group_key, 'breakdowns') || []    
    entry = breakdowns.find { |e| e['category']&.casecmp(category) == 0 }
    return entry['amount'].to_f if entry
    
    # For 401K, also try without union prefix (e.g., '401k' for 'AEA-401K')
    if category.include?('-401K')
      entry = breakdowns.find { |e| e['category']&.casecmp('401k') == 0 || e['category']&.casecmp('401K') == 0 }
      return entry['amount'].to_f if entry
    end
    
    if category.include?('Annuity')
      entry = breakdowns.find { |e| e['category']&.casecmp('annuity') == 0 }
      return entry['amount'].to_f if entry
    end
    
    0.0
  end

  # === Job Titles & Employees ===
  def build_job_titles(items, union_code, columns = [])
    items
      .group_by { |i| i.line_item_data['job_title'].presence || UNKNOWN_JOB_TITLE }
      .map do |title, group|
        {
          title: title,
          category: union_code,
          totals: build_totals(group, columns, union_code: union_code),
          employees: build_employees(group, columns, union_code: union_code)
        }
      end
  end

  def build_employees(items, columns = [], union_code: nil)
    items.map { |i| build_employee(i.line_item_data, columns, union_code: union_code) }
  end

  def build_employee(data, columns = [], union_code: nil)
    employee = {
      name: data['company_name'].presence || data['full_name'].presence || 'Unknown',
      salary: data.dig('wages', 'salary')&.values&.first.to_f
    }
    employee[:adjustments] = data.dig('wages', 'salary_adjustments', 'total').to_f
    employee[:vacation_pay] = salary_adjustment_amount(data, 'Vacation Pay')
    employee[:gross_salary] = data.dig('wages', 'total').to_f
    employee[:breakdown] = employee_breakdown(data, columns)

    add_identification(employee, data)
    employee
  end

  def add_identification(employee, data)
    if data['company_name'].present?
      employee[:company_name] = data['company_name']
      ein = data['ein'].presence || data['fein'].presence
      employee[:ein] = ein if ein
    elsif data['ssn'].present?
      employee[:ssn] = data['ssn']
    end
  end

  # === Breakdown ===
  def employee_breakdown(data, columns = [])
    breakdown = {}

    columns.each do |col|
      case col[:source]
      when :deduction
        breakdown[col[:key]] = deduction_amount(data, col[:category])
      when :employer_fringe
        breakdown[col[:key]] = employer_fringe_amount(data, col[:category])
      when :salary_adjustment
        breakdown[col[:key]] = salary_adjustment_amount(data, col[:category])
      when :meta
        breakdown[col[:key]] = col[:key] == :deferral_rate ? deferral_rate_for(data) : nil
      end
    end

    breakdown
  end

  # === Union Data & Persistence ===
  def create_union_line_items(union, items, columns = [])
    items.each do |line_item|
      next unless line_item.line_item_data['payee_type'].in?(%w[employee loanout])

      payee = Payee.find_by(id: line_item.line_item_data['payee_id'])
      next unless payee

      PayrollUnionLineItem.find_or_create_by(
        payroll_run: payroll_run,
        payroll_line_item: line_item,
        union_association_id: union.id,
        payee: payee
      ) do |pli|
        pli.job_title = line_item.line_item_data['job_title']
        pli.union_data = build_union_data(line_item.line_item_data, union, columns)
      end
    end
  end

  def build_union_data(data, union, columns = [])
    union_data = {
      status: union_status(union.id),
      amount: data['gross_salary'].to_f,
      deferral_rate: deferral_rate_for(data)
    }

    columns.each do |col|
      next if col[:source] == :meta

      case col[:source]
      when :deduction
        union_data[col[:key]] = deduction_amount(data, col[:category])
      when :employer_fringe
        union_data[col[:key]] = employer_fringe_amount(data, col[:category])
      when :salary_adjustment
        union_data[col[:key]] = salary_adjustment_amount(data, col[:category])
      end
    end

    union_data
  end

  # === Deferral Rate ===
  def deferral_rate_for(data)
    payee_id = data['payee_id']
    return 0.0 unless payee_id

    payee = Payee.find_by(id: payee_id)
    return 0.0 unless payee&.internal_payee_engagement

    benefits = payee.internal_payee_engagement.benefits
    k401_percentage = benefits['opt_in_401k_percentage']
    return 0.0 unless k401_percentage

    k401_percentage.to_f
  end

  # === Status ===
  def union_status(union_id)
    PayrollUnionLineItem
      .find_by(payroll_run: payroll_run, union_association_id: union_id)
      &.union_data&.dig('status') || 'draft'
  end

  # === Report Columns from Parser ===
  def report_columns_for(union)
    company = payroll_run.company
    company_union_config = company.union_config_for(union)
    mapped_agreement_type = company_union_config&.rule_agreement_type

    rule_version = if mapped_agreement_type
                     UnionRuleVersion.active
                                     .where(union_association_id: union.id, agreement_type: mapped_agreement_type)
                                     .order(:effective_from)
                                     .last
                   else
                     UnionRuleVersion.active
                                     .where(union_association_id: union.id)
                                     .order(:effective_from)
                                     .last
                   end

    return [nil, []] unless rule_version

    parser = UnionRuleParser.for(union_code: union.code, agreement_type: rule_version.agreement_type)
                            .new(rule_version)
    [parser, parser.report_columns]
  rescue UnionRuleParser::UnknownUnionError
    [nil, []]
  end
end
