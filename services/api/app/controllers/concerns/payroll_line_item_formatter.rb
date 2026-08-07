module PayrollLineItemFormatter
  extend ActiveSupport::Concern

  def format_detailed_line_item(line_item)
    payee = line_item.payee
    engagement = payee.internal_payee_engagement

    names = extract_payee_names(payee)
    pay_components = calculate_pay_components(line_item, engagement)

    build_response_hash(line_item, payee, engagement, names, pay_components)
  end

  private

  def extract_payee_names(payee)
    external_member = payee.payable_type == 'ExternalCompanyMember' ? payee.payable : nil
    business_profile = external_member&.business_profile
    user_profile = external_member&.user_profile

    full_name = if payee.payee_type == 'loanout' && user_profile
                  "#{user_profile.first_name} #{user_profile.last_name}".strip
                else
                  payee.full_name
                end

    company_name = payee.payee_type == 'loanout' ? business_profile&.company_name : nil

    { full_name: full_name, company_name: company_name }
  end

  def calculate_pay_components(line_item, engagement)
    {
      pay_rate: line_item.payrollable.base_rate,
      salary_adjustments: format_salary_adjustments(line_item),
      increments: format_increments(line_item),
      deductions: format_deductions(line_item, engagement),
      allowances: format_allowances(line_item),
      reimbursements: format_reimbursements(line_item),
      taxes: format_taxes(line_item),
      employer_fringes: format_employer_fringes(line_item)
    }
  end

  def format_salary_adjustments(line_item)
    adjustments = line_item.payrollable.payroll_salary_adjustments.map do |adj|
      {
        id: adj.id,
        name: adj.salary_adjustment_category&.name,
        category: adj.salary_adjustment_category&.name,
        rate: adj.rate,
        units: adj.units,
        amount: adj.amount,
        prorate_data: adj.prorate_data,
        cost_code: adj.cost_code,
        class_code: adj.class_code
      }
    end
    { breakdown: adjustments, total: adjustments.sum { |adj| adj[:amount].to_f } }
  end

  def format_increments(line_item)
    increments = line_item.payrollable.payroll_increments.map do |inc|
      {
        id: inc.id,
        name: inc.increment_type,
        description: inc.description,
        rate: inc.rate,
        units: inc.units,
        amount: inc.amount,
        cost_code: inc.cost_code,
        class_code: inc.class_code,
        source: 'default'
      }
    end
    { breakdown: increments, total: increments.sum { |inc| inc[:amount].to_f } }
  end

  def format_deductions(line_item, engagement)
    payee_deductions = engagement&.payee_adjustments&.where(adjustment_type: 'deduction')&.map do |ded|
      { id: ded.id, name: ded.category, amount: ded.amount, frequency: ded.frequency, units: 1.0, source: 'payee' }
    end || []

    payroll_deductions = line_item.payrollable.payroll_deductions.map do |ded|
      {
        id: ded.id,
        name: map_deduction_name_with_union_code(ded.deduction_type, engagement),
        category: ded.deduction_category,
        type: ded.deduction_type,
        rate: ded.rate,
        units: ded.units,
        amount: ded.amount,
        class_code: ded.class_code,
        is_catch_up: ded.is_catch_up,
        source: ded.source
      }
    end

    representative_deductions = format_representative_deductions(line_item, engagement)
    all_deductions = payee_deductions + payroll_deductions + representative_deductions
    total = payroll_deductions.sum { |ded| ded[:amount].to_f } + representative_deductions.sum do |ded|
      ded[:amount].to_f
    end

    { breakdown: all_deductions, total: total }
  end

  def format_representative_deductions(line_item, engagement)
    return [] unless line_item.payrollable.is_a?(PayrollEmployee)

    employee = line_item.payrollable
    employee.reload

    Representative.kept.where(representative_type: %w[agent manager], internal_payee_engagement: engagement)
                  .filter_map do |rep|
                    fee_amount = AgentManagerCommissionService.calculate_fee(employee, rep)
                    next unless fee_amount.positive?

                    percentage = AgentManagerCommissionService.percentage_for_earning_code(rep, employee.selected_pay_rate&.earning_code)
                    {
                      id: "#{rep.representative_type}_#{rep.id}",
                      name: "#{rep.representative_type.humanize} Fee",
                      rate: percentage,
                      units: 1.0,
                      amount: fee_amount,
                      source: 'default'
                    }
    end
  end

  def format_allowances(line_item)
    allowances = line_item.payrollable.payroll_allowances.map do |all|
      {
        id: all.id,
        name: all.allowance_type,
        description: all.description,
        amount: all.amount,
        cost_code: all.cost_code,
        class_code: all.class_code
      }
    end
    { breakdown: allowances, total: allowances.sum { |all| all[:amount].to_f } }
  end

  def format_reimbursements(line_item)
    reimbursements = line_item.payrollable.payroll_reimbursements.map do |reimb|
      {
        id: reimb.id,
        name: reimb.reimbursement_type,
        description: reimb.description,
        amount: reimb.amount,
        cost_code: reimb.cost_code,
        class_code: reimb.class_code,
        document_url: reimb.document.attached? ? url_for(reimb.document) : nil
      }
    end
    { breakdown: reimbursements, total: reimbursements.sum { |reimb| reimb[:amount].to_f } }
  end

  def format_taxes(line_item)
    return { total: 0.0, breakdowns: [] } unless line_item.payrollable.is_a?(PayrollEmployee)
    return { total: 0.0, breakdowns: [] } if line_item.line_item_data.blank?

    # Read from line_item_data (populated after CheckHQ sync)
    taxes_data = line_item.line_item_data['taxes'] || {}
    {
      total: taxes_data['total'] || 0.0,
      breakdowns: taxes_data['breakdowns'] || []
    }
  end

  def format_employer_fringes(line_item)
    fringes = line_item.employer_fringes.map do |fringe|
      {
        id: fringe.id,
        name: format_fringe_name(fringe),
        amount: fringe.calculated_amount,
        source: fringe.source,
        calculation_basis: fringe.calculation_basis,
        union_name: fringe.union_name
      }
    end
    { breakdown: fringes, total: fringes.sum { |fringe| fringe[:amount].to_f } }
  end

  def format_fringe_name(fringe)
    case fringe.fringe_type
    when 'fica_match' then 'Fica match'
    when 'medicare_match' then 'Medicare match'
    when 'greenroom_fee' then 'Greenroom fee'
    when 'health_fund' then fringe.union_name ? "#{get_union_code_for_fringe(fringe.union_name)}-Health" : 'Health fund'
    when 'pension' then fringe.union_name ? "#{get_union_code_for_fringe(fringe.union_name)}-Pension" : 'Pension'
    when '401k_match' then fringe.union_name ? "#{get_union_code_for_fringe(fringe.union_name)}-401k" : '401k match'
    else
      fringe.fringe_type.humanize
    end
  end

  def build_response_hash(line_item, payee, engagement, names, components)
    payrollable = line_item.payrollable
    total_reimbursements_allowances = components[:reimbursements][:total] + components[:allowances][:total]

    response = {
      employee_id: line_item.payrollable_id,
      line_item_id: line_item.id,
      payee_id: payee.id,
      full_name: names[:full_name],
      payee_type: payee.payee_type,
      union_type: engagement&.payee_union_config&.union_association&.name,
      union_association_id: engagement&.payee_union_config&.union_association_id,
      pay_rate: components[:pay_rate],
      selected_pay_rate_id: payrollable.respond_to?(:selected_pay_rate_id) ? payrollable.selected_pay_rate_id : nil,
      available_pay_rates: format_available_pay_rates(engagement),
      salary_adjustments: components[:salary_adjustments],
      increments: components[:increments],
      total_gross_wages: payrollable.total_gross_wages,
      deductions: components[:deductions],
      allowances: components[:allowances],
      reimbursements: components[:reimbursements],
      total_reimbursements_allowances: total_reimbursements_allowances,
      taxes: components[:taxes],
      employer_fringes: components[:employer_fringes],
      net_pay: line_item.net_pay,
      paid: line_item.paid
    }

    if payrollable.respond_to?(:hours)
      default_hours = line_item.payroll_run.max_hours_for_frequency
      hours = payrollable.hours || default_hours
      response[:working_hours] = {
        hours: hours,
        hourly_rate: payrollable.hourly_rate,
        total_hourly_rate: hours * payrollable.hourly_rate.to_f
      }
    end

    response[:company_name] = names[:company_name] if names[:company_name]
    response
  end

  def map_deduction_name_with_union_code(deduction_type, engagement)
    union = engagement&.payee_union_config&.union_association
    return deduction_type unless union

    union_code = union.code
    return deduction_type unless union_code

    case deduction_type
    when 'Union Dues' then "#{union_code}-Dues"
    when '401k' then "#{union_code}-401K"
    else
      deduction_type
    end
  end

  def get_union_code_for_fringe(union_name)
    union = Union.find_by(name: union_name)
    union&.code || union_name
  end

  def format_available_pay_rates(engagement)
    return [] unless engagement

    # Get pay rates based on company union transition status
    engagement.payee.payable.company
    pay_rates = if @company.union_transition_status == 'stable'
                  engagement&.payee_pay_rates&.kept&.active_records
                else
                  engagement&.payee_pay_rates&.kept&.where(effective_end_date: (@company.effective_start_date - 1.day).strftime('%Y-%m-%d'))
                end

    pay_rates.map do |rate|
      {
        id: rate.id,
        pay_rate: rate.amount.to_s,
        amount: rate.amount.to_s,
        period: rate.period ? format_period(rate.period) : nil,
        earning_code: rate.earning_code,
        cost_code: rate.cost_code,
        classification: rate.classification
      }
    end
  end

  def format_period(period)
    return '' unless period

    case period.to_s.downcase
    when 'weekly' then 'week'
    when 'biweekly' then 'biweek'
    when 'monthly' then 'month'
    when 'yearly' then 'year'
    when 'daily' then 'day'
    when 'hourly' then 'hour'
    else period
    end
  end
end
