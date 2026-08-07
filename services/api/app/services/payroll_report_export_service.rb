class PayrollReportExportService
  DATE_FORMAT = '%Y-%m-%d'.freeze

  def initialize(company:, report:)
    @company = company
    @report = report
    @parser = PayrollSummaryParser.new(@company)
  end

  def generate_pdf
    start_date = @report.is_a?(Hash) ? @report[:start_date] : @report.start_date
    end_date = @report.is_a?(Hash) ? @report[:end_date] : @report.end_date

    *_, payroll_summaries = @parser.fetch_report_data(
      start_date.strftime(DATE_FORMAT),
      end_date.strftime(DATE_FORMAT)
    )

    consolidated_summary = @parser.build_consolidated_summary(payroll_summaries)

    Prawn::Document.new(page_size: 'A4', margin: 40) do |pdf|
      @pdf = pdf

      add_production_info(pdf)
      add_summary_overview(pdf, consolidated_summary)
      add_payees_section(pdf, consolidated_summary)
      add_employer_fees_section(pdf, consolidated_summary)
      add_union_benefits_section(pdf, consolidated_summary)
      add_miscellaneous_section(pdf, consolidated_summary)
    end
  end

  def generate_csv
    start_date = @report.is_a?(Hash) ? @report[:start_date] : @report.start_date
    end_date = @report.is_a?(Hash) ? @report[:end_date] : @report.end_date

    *_, payroll_summaries = @parser.fetch_report_data(
      start_date.strftime(DATE_FORMAT),
      end_date.strftime(DATE_FORMAT)
    )

    consolidated_summary = @parser.build_consolidated_summary(payroll_summaries)
    csv_data = build_csv_data(consolidated_summary)
    csv_data.map { |row| row.join("\t") }.join("\n")
  end

  private

  def build_csv_data(consolidated_summary)
    csv_data = [%w[Section Item Amount]]

    add_summary_csv_section(csv_data, consolidated_summary)
    add_payees_csv_section(csv_data, consolidated_summary)
    add_employer_fees_csv_section(csv_data, consolidated_summary)
    add_union_benefits_csv_section(csv_data, consolidated_summary)
    add_miscellaneous_csv_section(csv_data, consolidated_summary)

    csv_data
  end

  def add_summary_csv_section(csv_data, summary)
    total_payees = calculate_total_payees(summary)
    total_wages = summary.dig('employees', :wages, :total) || 0
    total_net_pay = calculate_total_net_pay(summary)

    csv_data << ['Summary', 'Total Payees', total_payees]
    csv_data << ['', 'Total Gross Wages', format_currency_plain(total_wages)]
    csv_data << ['', 'Total Net Pay', format_currency_plain(total_net_pay)]
  end

  def add_payees_csv_section(csv_data, summary)
    amounts = extract_payee_amounts(summary)
    payees_total = amounts.values.sum

    csv_data << ['Payees', 'Employees', format_currency_plain(amounts[:employee])]
    csv_data << ['', 'Loan Outs', format_currency_plain(amounts[:loanout])]
    csv_data << ['', 'Vendors', format_currency_plain(amounts[:vendor])]
    csv_data << ['', 'Contractors', format_currency_plain(amounts[:contractor])]
    csv_data << ['', 'Bills', format_currency_plain(amounts[:bills])]
    csv_data << ['', 'Total', format_currency_plain(payees_total)]
  end

  def add_employer_fees_csv_section(csv_data, summary)
    tax_totals = calculate_tax_totals(summary)

    csv_data << ['Employer Fees', '', '']
    tax_totals.each { |category, amount| csv_data << ['', category, format_currency_plain(amount)] }
    csv_data << ['', 'Total', format_currency_plain(tax_totals.values.sum)]
  end

  def add_union_benefits_csv_section(csv_data, summary)
    deduction_totals = calculate_deduction_totals(summary)

    csv_data << ['Union Benefits', '', '']
    deduction_totals.each { |category, amount| csv_data << ['', category, format_currency_plain(amount)] }
    csv_data << ['', 'Total', format_currency_plain(deduction_totals.values.sum)]
  end

  def add_miscellaneous_csv_section(csv_data, summary)
    addition_totals = calculate_addition_totals(summary)

    csv_data << ['Miscellaneous', '', '']
    addition_totals.each { |category, amount| csv_data << ['', category, format_currency_plain(amount)] }
    csv_data << ['', 'Total', format_currency_plain(addition_totals.values.sum)]
  end

  def calculate_total_payees(summary)
    %w[employees loanouts contractors vendors bills].sum { |type| summary.dig(type, :count) || 0 }
  end

  def calculate_total_net_pay(summary)
    (summary.dig('employees', :net_pay) || 0) +
      (summary.dig('vendors', :items, :total) || 0) +
      (summary.dig('contractors', :items, :total) || 0)
  end

  def extract_payee_amounts(summary)
    {
      employee: summary.dig('employees', :wages, :total) || 0,
      loanout: summary.dig('loanouts', :wages, :total) || 0,
      contractor: summary.dig('contractors', :items, :total) || 0,
      vendor: summary.dig('vendors', :items, :total) || 0,
      bills: summary.dig('bills', :items, :total) || 0
    }
  end

  def calculate_tax_totals(summary)
    employee_taxes = summary.dig('employees', :taxes, :breakdowns) || []
    employer_fringe = summary.dig('employees', :employer_fringe, :breakdowns) || []
    tax_fringe = employer_fringe.select { |item| item['type'] == 'tax' }
    all_taxes = employee_taxes + tax_fringe

    group_by_category(all_taxes)
  end

  def calculate_deduction_totals(summary)
    deductions = []
    deductions += summary.dig('employees', :deductions, :breakdowns) || []
    deductions += summary.dig('loanouts', :deductions, :breakdowns) || []

    group_by_category(deductions)
  end

  def calculate_addition_totals(summary)
    additions = []
    additions += summary.dig('employees', :additions, :breakdowns) || []
    additions += summary.dig('employees', :reimbursements, :breakdowns) || []
    additions += summary.dig('employees', :wages, :increments, :breakdowns) || []

    group_by_category(additions)
  end

  def group_by_category(items)
    totals = {}
    items.each do |item|
      category = item['category'].to_s.capitalize
      totals[category] = (totals[category] || 0) + (item['amount'] || 0)
    end
    totals
  end

  def format_currency_plain(amount)
    format('%.2f', amount || 0)
  end

  # ─────────────────────────────────────────
  # SHARED TEXT ALIGNMENT HELPERS
  # ─────────────────────────────────────────
  def aligned_row(pdf, label, value)
    label_width = 180 # width for left label
    colon_x = 10 + label_width + 10   # fixed position for colon
    value_x = colon_x + 12            # value starts after colon
    row_height = 16

    # Label (left aligned)
    pdf.text_box(
      label,
      at: [10, pdf.cursor],
      width: label_width,
      height: row_height,
      size: 12
    )

    # Colon (center column)
    pdf.text_box(
      ':',
      at: [colon_x, pdf.cursor],
      width: 10,
      height: row_height,
      size: 12
    )

    # Value (right side)
    pdf.text_box(
      value.to_s,
      at: [value_x, pdf.cursor],
      width: 300,
      height: row_height,
      size: 12
    )

    pdf.move_down row_height
  end

  # Backward compatibility for your existing calls
  def format_line(label, value)
    aligned_row(@pdf, label, value)
    ''
  end

  def format_currency(amount)
    "$#{format('%.2f', amount || 0)}"
  end

  # ─────────────────────────────────────────
  # SECTION: PRODUCTION INFO
  # ─────────────────────────────────────────
  def add_production_info(pdf)
    start_y = pdf.cursor
    pdf.move_down 10

    report_start_date = @report.is_a?(Hash) ? @report[:start_date] : @report.start_date
    report_end_date = @report.is_a?(Hash) ? @report[:end_date] : @report.end_date

    aligned_row(pdf, 'Production Name', @company.name)
    aligned_row(pdf, 'Production Type', @company.company_type || 'N/A')
    aligned_row(pdf, 'EIN', @company.fein || 'N/A')
    aligned_row(pdf, 'Report Period',
                "#{report_start_date&.strftime('%d %b %Y')} - #{report_end_date&.strftime('%d %b %Y')}")

    pdf.stroke_color 'CCCCCC'
    pdf.stroke_rectangle [0, start_y], 515, start_y - pdf.cursor + 10
    pdf.stroke_color '000000'

    pdf.move_down 20
  end

  # ─────────────────────────────────────────
  # SECTION: SUMMARY OVERVIEW
  # ─────────────────────────────────────────
  def add_summary_overview(pdf, summary)
    start_y = pdf.cursor
    pdf.move_down 10

    pdf.indent(10) do
      pdf.text 'Summary Overview', size: 16, style: :bold
      pdf.move_down 10
    end

    total_payees = (summary.dig('employees', :count) || 0) +
                   (summary.dig('loanouts', :count) || 0) +
                   (summary.dig('contractors', :count) || 0) +
                   (summary.dig('vendors', :count) || 0) +
                   (summary.dig('bills', :count) || 0)

    # Calculate total wages from all payee types
    total_wages = summary.dig('employees', :wages, :total) || 0

    # Calculate total net pay from all payee types
    total_net_pay = (summary.dig('employees', :net_pay) || 0) +
                    (summary.dig('vendors', :items, :total) || 0) +
                    (summary.dig('contractors', :items, :total) || 0)

    aligned_row(pdf, 'Total Payees', total_payees)
    aligned_row(pdf, 'Total Gross Wages', format_currency(total_wages))
    aligned_row(pdf, 'Total Net Pay', format_currency(total_net_pay))

    pdf.stroke_color 'CCCCCC'
    pdf.stroke_rectangle [0, start_y], 515, start_y - pdf.cursor + 10
    pdf.stroke_color '000000'

    pdf.move_down 20
  end

  # ─────────────────────────────────────────
  # SECTION: PAYEES
  # ─────────────────────────────────────────
  def add_payees_section(pdf, summary)
    start_y = pdf.cursor
    pdf.move_down 10

    pdf.indent(10) do
      pdf.text 'Payees', size: 16, style: :bold
      pdf.move_down 10
    end

    employee_amount = summary.dig('employees', :wages, :total) || 0
    loanout_amount = summary.dig('loanouts', :wages, :total) || 0
    contractor_amount = summary.dig('contractors', :items, :total) || 0
    vendor_amount = summary.dig('vendors', :items, :total) || 0
    bills_amount = summary.dig('bills', :items, :total) || 0

    total = employee_amount + loanout_amount + contractor_amount + vendor_amount + bills_amount

    aligned_row(pdf, 'Employee', format_currency(employee_amount))
    aligned_row(pdf, 'Loan-Out', format_currency(loanout_amount))
    aligned_row(pdf, 'Contractor/Vendor', format_currency(contractor_amount + vendor_amount))
    aligned_row(pdf, 'Bills', format_currency(bills_amount))
    aligned_row(pdf, 'Total', format_currency(total))

    pdf.stroke_color 'CCCCCC'
    pdf.stroke_rectangle [0, start_y], 515, start_y - pdf.cursor + 10
    pdf.stroke_color '000000'

    pdf.move_down 20
  end

  # ─────────────────────────────────────────
  # SECTION: EMPLOYER FEES
  # ─────────────────────────────────────────
  def add_employer_fees_section(pdf, summary)
    start_y = pdf.cursor
    pdf.move_down 10

    pdf.indent(10) do
      pdf.text 'Employer Fees', size: 16, style: :bold
      pdf.move_down 10
    end

    # Combine taxes and employer_fringe breakdowns (type === 'tax')
    employee_taxes = summary.dig('employees', :taxes, :breakdowns) || []
    employer_fringe = summary.dig('employees', :employer_fringe, :breakdowns) || []
    tax_fringe = employer_fringe.select { |item| item['type'] == 'tax' }

    all_taxes = employee_taxes + tax_fringe

    # Group and sum by category
    tax_totals = {}
    all_taxes.each do |tax|
      category = tax['category'].to_s.capitalize
      tax_totals[category] = (tax_totals[category] || 0) + (tax['amount'] || 0)
    end

    total = tax_totals.values.sum

    # Display each tax category
    tax_totals.each do |category, amount|
      aligned_row(pdf, category, format_currency(amount))
    end

    aligned_row(pdf, 'Total', format_currency(total))

    pdf.stroke_color 'CCCCCC'
    pdf.stroke_rectangle [0, start_y], 515, start_y - pdf.cursor + 10
    pdf.stroke_color '000000'

    pdf.move_down 20
  end

  # ─────────────────────────────────────────
  # SECTION: UNION BENEFITS
  # ─────────────────────────────────────────
  def add_union_benefits_section(pdf, summary)
    start_y = pdf.cursor
    pdf.move_down 10

    pdf.indent(10) do
      pdf.text 'Union Benefits', size: 16, style: :bold
      pdf.move_down 10
    end

    # Combine deductions from employees and loanouts
    deductions = []
    deductions += summary.dig('employees', :deductions, :breakdowns) || []
    deductions += summary.dig('loanouts', :deductions, :breakdowns) || []

    # Group and sum by category
    deduction_totals = {}
    deductions.each do |deduction|
      category = deduction['category'].to_s.capitalize
      deduction_totals[category] = (deduction_totals[category] || 0) + (deduction['amount'] || 0)
    end

    total = deduction_totals.values.sum

    # Display each deduction category
    deduction_totals.each do |category, amount|
      aligned_row(pdf, category, format_currency(amount))
    end

    aligned_row(pdf, 'Total', format_currency(total))

    pdf.stroke_color 'CCCCCC'
    pdf.stroke_rectangle [0, start_y], 515, start_y - pdf.cursor + 10
    pdf.stroke_color '000000'

    pdf.move_down 20
  end

  # ─────────────────────────────────────────
  # SECTION: MISC
  # ─────────────────────────────────────────
  def add_miscellaneous_section(pdf, summary)
    start_y = pdf.cursor
    pdf.move_down 10

    pdf.indent(10) do
      pdf.text 'Miscellaneous', size: 16, style: :bold
      pdf.move_down 10
    end

    # Combine additions, reimbursements, and wage increments
    additions = []
    additions += summary.dig('employees', :additions, :breakdowns) || []
    additions += summary.dig('employees', :reimbursements, :breakdowns) || []
    additions += summary.dig('employees', :wages, :increments, :breakdowns) || []

    # Group and sum by category
    addition_totals = {}
    additions.each do |addition|
      category = addition['category'].to_s.capitalize
      addition_totals[category] = (addition_totals[category] || 0) + (addition['amount'] || 0)
    end

    total = addition_totals.values.sum

    # Display each addition category
    addition_totals.each do |category, amount|
      aligned_row(pdf, category, format_currency(amount))
    end

    aligned_row(pdf, 'Total', format_currency(total))

    pdf.stroke_color 'CCCCCC'
    pdf.stroke_rectangle [0, start_y], 515, start_y - pdf.cursor + 10
    pdf.stroke_color '000000'

    pdf.move_down 20
  end
end
