class OverallSummaryService
  def initialize(payroll_run, payroll_summary_data = nil)
    @payroll_run = payroll_run
    @payroll_summary_data = payroll_summary_data
    @payee_cache = {}
  end

  def generate_summary
    all_data = all_payees_data

    {
      data: {
        payroll_run: build_payroll_run_data,
        total_overall_summary: build_total_summaries(all_data),
        overall_summary: {
          grand_totals: build_grand_totals(all_data)
        }
      }
    }
  end

  private

  # === Payroll Run Summary ===
  def build_payroll_run_data
    {
      id: @payroll_run.id,
      period_start: @payroll_run.period_start,
      period_end: @payroll_run.period_end,
      frequency: @payroll_run.frequency,
      status: @payroll_run.status,
      payday: @payroll_run.pay_date
    }
  end

  def build_total_summaries(all_data)
    {
      debit_account: masked_account_number,
      debit_amount: calculate_direct_deposit_amount(all_data),
      checks_issued: calculate_checks_issued(all_data),
      total_payroll: calculate_total_payroll(all_data)
    }
  end

  def masked_account_number
    acct = @payroll_run.company.bank_config&.account_number
    acct ? "XXXX#{acct.last(4)}" : nil
  end

  # === Grand Totals ===
  def build_grand_totals(all_data)
    {
      total_net_pay: build_net_pay_with_breakdowns,
      total_taxes: calculate_taxes(all_data),
      total_reimbursements: calculate_reimbursements(all_data),
      total_allowances: calculate_allowances(all_data),
      total_benefits: calculate_benefits(all_data),
      deductions: calculate_deductions(all_data),
      green_room: calculate_green_room(all_data),
      postage: calculate_postage(all_data),
      payment_methods: calculate_payment_methods(all_data),
      total_payroll: calculate_total_payroll(all_data)
    }
  end

  # === Payee Data ===
  def all_payees_data
    @all_payees_data ||= get_employees_data + get_vendors_data + get_contractors_data
  end

  def get_employees_data
    build_payroll_data(@payroll_run.payroll_employees, %w[employee loanout])
  end

  def get_vendors_data
    build_payroll_data(@payroll_run.payroll_third_parties.where(third_party_type: %w[vendor child_trust agent manager]), [])
  end

  def get_contractors_data
    build_payroll_data(@payroll_run.payroll_third_parties, ['contractor'])
  end

  def build_payroll_data(scope, valid_types)
    scope.includes(:payroll_line_item, :payee).filter_map do |record|
      next unless record.payee
      next if valid_types.any? && valid_types.exclude?(record.payee.payee_type)

      line_item = record.payroll_line_item
      next unless line_item&.line_item_data

      data = line_item.line_item_data.deep_symbolize_keys
      data[:net_pay] ||= 0
      data[:payee_id] ||= record.payee.id
      data.merge(payee_type: record.payee.payee_type)
    end
  end

  # === Calculation Helpers ===

  def calculate_taxes(data)
    employee_taxes = numeric_hash
    employer_taxes = numeric_hash

    data.each do |item|
      item[:taxes]&.dig(:breakdowns)&.each { |t| employee_taxes[t[:category]] += t[:amount].to_f }
      item[:employer_fringe]&.dig(:breakdowns)
                            &.select { |b| b[:source] == 'checkhq' }
                            &.each { |t| employer_taxes[t[:category]] += t[:amount].to_f }
    end

    {
      total: employee_taxes.values.sum + employer_taxes.values.sum,
      employee_taxes: build_total_with_breakdowns(employee_taxes, 'tax'),
      employer_taxes: build_total_with_breakdowns(employer_taxes, 'tax')
    }
  end

  def calculate_reimbursements(data)
    reimb = numeric_hash
    payee_ids = extract_payee_ids(data)

    PayrollReimbursement.joins(:payroll_line_item)
                        .where(payroll_line_items: { id: get_line_item_ids_for_payees(payee_ids) })
                        .find_each { |r| reimb[r.reimbursement_type] += r.amount.to_f }

    build_total_with_breakdowns(reimb, 'misc')
  end

  def calculate_allowances(data)
    allow = numeric_hash
    payee_ids = extract_payee_ids(data)

    PayrollAllowance.joins(:payroll_line_item)
                    .where(payroll_line_items: { id: get_line_item_ids_for_payees(payee_ids) })
                    .find_each { |a| allow[a.allowance_type] += a.amount.to_f }

    build_total_with_breakdowns(allow, 'allowance')
  end

  def calculate_benefits(data)
    benefits = numeric_hash
    data.each do |item|
      item[:employer_fringe]&.dig(:breakdowns)
                            &.select { |b| b[:union_name] }
                            &.each { |b| benefits[b[:category]] += b[:amount].to_f }
    end
    build_total_with_breakdowns(benefits, 'union')
  end

  def calculate_deductions(data)
    deductions = numeric_hash
    data.each { |item| item[:deductions]&.dig(:breakdowns)&.each { |d| deductions[d[:category]] += d[:amount].to_f } }

    payee_ids = extract_payee_ids(data)
    PayrollDeduction.joins(:payroll_line_item)
                    .where(payroll_line_items: { id: get_line_item_ids_for_payees(payee_ids) })
                    .where(deduction_type: %w[agentfee managerfee])
                    .find_each do |d|
                      key = d.deduction_type == 'agentfee' ? 'Agent' : 'Manager'
                      deductions[key] += d.calculated_amount.to_f
    end

    build_total_with_breakdowns(deductions, 'union')
  end

  def calculate_green_room(data)
    green_room = numeric_hash
    data.each do |item|
      item[:employer_fringe]&.dig(:breakdowns)
                            &.select { |b| b[:category] == 'Greenroom fee' }
                            &.each { |b| green_room['Green Room Fees'] += b[:amount].to_f }
    end
    build_total_with_breakdowns(green_room, 'misc')
  end

  def calculate_postage(data)
    check_count = data.count { |d| payee_payment_method(d[:payee_id]) == 'check' }
    total = check_count * 1.0
    {
      total: total,
      breakdowns: total.positive? ? [{ category: 'Postage Fees', type: 'misc', amount: total }] : []
    }
  end

  def calculate_payment_methods(data)
    grouped = data.group_by { |d| payee_payment_method(d[:payee_id]) }
    direct = grouped['direct_deposit'].to_a.sum { |d| d[:net_pay].to_f }
    check = grouped['check'].to_a.sum { |d| d[:net_pay].to_f }

    build_total_with_breakdowns({ 'Direct Deposit' => direct, 'Check' => check }, 'payment')
  end

  def calculate_checks_issued(data)
    data.sum { |d| payee_payment_method(d[:payee_id]) == 'check' ? d[:net_pay].to_f : 0 }
  end

  def calculate_direct_deposit_amount(data)
    data.sum { |d| payee_payment_method(d[:payee_id]) == 'check' ? 0 : d[:net_pay].to_f }
  end

  # === Helper Methods ===

  def build_net_pay_with_breakdowns
    employees_total = sum_net_pay(get_employees_data)
    vendors_total = sum_net_pay(get_vendors_data)
    contractors_total = sum_net_pay(get_contractors_data)

    {
      total: employees_total + vendors_total + contractors_total,
      breakdowns: [
        { category: 'Employees', type: 'payee_type', amount: employees_total },
        { category: 'Vendors', type: 'payee_type', amount: vendors_total },
        { category: 'Contractors', type: 'payee_type', amount: contractors_total }
      ]
    }
  end

  def numeric_hash
    Hash.new(0)
  end

  def build_total_with_breakdowns(hash, type)
    {
      total: hash.values.sum,
      breakdowns: hash.filter_map { |cat, amt| { category: cat, type: type, amount: amt } if amt.positive? }
    }
  end

  def sum_net_pay(data)
    data.sum { |d| d[:net_pay].to_f }
  end

  def calculate_total_payroll(data)
    net_pay_total = sum_net_pay(data)
    deductions_total = calculate_deductions(data)[:total]
    taxes_total = calculate_taxes(data)[:total]
    benefits_total = calculate_benefits(data)[:total]
    postage_total = calculate_postage(data)[:total]
    green_room_total = calculate_green_room(data)[:total]

    net_pay_total + taxes_total + benefits_total + deductions_total + postage_total + green_room_total
  end

  def extract_payee_ids(data)
    data.pluck(:payee_id).compact
  end

  def payee_for(id)
    @payee_cache[id] ||= Payee.find_by(id: id)
  end

  def payee_payment_method(payee_id)
    payee_for(payee_id)&.payment_config&.payment_method || 'direct_deposit'
  end

  def get_line_item_ids_for_payees(payee_ids)
    employee_ids = @payroll_run.payroll_employees.joins(:payee).where(payees: { id: payee_ids }).ids
    third_party_ids = @payroll_run.payroll_third_parties.joins(:payee).where(payees: { id: payee_ids }).ids
    one_time_ids = @payroll_run.payroll_one_time_payees.ids

    PayrollLineItem.where(
      "(payrollable_type = 'PayrollEmployee' AND payrollable_id IN (?)) OR " \
      "(payrollable_type = 'PayrollThirdParty' AND payrollable_id IN (?)) OR " \
      "(payrollable_type = 'PayrollOneTimePayee' AND payrollable_id IN (?))",
      employee_ids, third_party_ids, one_time_ids
    ).ids
  end
end
