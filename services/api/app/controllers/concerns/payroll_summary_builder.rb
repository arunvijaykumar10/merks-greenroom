module PayrollSummaryBuilder
  extend ActiveSupport::Concern

  def set_company
    return head :bad_request unless params[:company_id].to_s.match?(/\A\d+\z/)

    @company = policy_scope(Company).find(params[:company_id].to_i)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def build_wages_summary(items)
    salary_performance_total = 0
    salary_rehearsal_total = 0
    salary_adjustments = Hash.new(0)
    increments = Hash.new(0)

    items.each do |item|
      data = item.line_item_data
      wages = data['wages'] || {}

      # Handle salary structure
      if wages['salary']
        salary = wages['salary']
        if salary['category'] && salary['amount']
          amount = salary['amount'].to_f
          if salary['category'].include?('performance')
            salary_performance_total += amount
          elsif salary['category'].include?('rehearsal')
            salary_rehearsal_total += amount
          end
        end
      end

      if wages['salary_adjustments'] && wages['salary_adjustments']['breakdowns']
        wages['salary_adjustments']['breakdowns'].each do |adj|
          salary_adjustments[adj['category']] += adj['amount'].to_f
        end
      end

      next unless wages['increments'] && wages['increments']['breakdowns']

      wages['increments']['breakdowns'].each do |inc|
        increments[inc['category']] += inc['amount'].to_f
      end
    end

    salary_adjustments_total = salary_adjustments.values.sum
    increments_total = increments.values.sum
    total_salary = salary_performance_total + salary_rehearsal_total
    total_wages = total_salary + salary_adjustments_total + increments_total

    {
      total: total_wages,
      salary: {
        total: total_salary,
        breakdowns: [
          {
            category: 'salary_rehearsal',
            amount: salary_rehearsal_total.to_s
          },
          {
            category: 'salary_performance',
            amount: salary_performance_total.to_s
          }
        ]
      },
      salary_adjustments: {
        total: salary_adjustments_total,
        breakdowns: salary_adjustments.map { |cat, amt| { category: cat, amount: amt } }
      },
      increments: {
        total: increments_total,
        breakdowns: increments.map { |cat, amt| { category: cat, type: 'misc', amount: amt } }
      }
    }
  end

  def build_additions_summary(items)
    additions = Hash.new(0)

    items.each do |item|
      data = item.line_item_data
      next unless data['additions'] && data['additions']['breakdowns']

      data['additions']['breakdowns'].each do |add|
        additions[add['category']] += add['amount'].to_f
      end
    end

    total = additions.values.sum
    {
      total: total,
      breakdowns: additions.map { |cat, amt| { category: cat, type: 'misc', amount: amt } }
    }
  end

  def build_taxes_summary(items)
    taxes = Hash.new(0)

    items.each do |item|
      data = item.line_item_data
      next unless data['taxes'] && data['taxes']['breakdowns']

      data['taxes']['breakdowns'].each do |tax|
        taxes[tax['category']] += tax['amount'].to_f
      end
    end

    total = taxes.values.sum

    {
      total: total,
      breakdowns: taxes.map { |cat, amt| { category: cat, type: 'tax', amount: amt } }
    }
  end

  def build_reimbursements_summary(items)
    reimbursements = Hash.new(0)

    items.each do |item|
      data = item.line_item_data
      next unless data['reimbursements'] && data['reimbursements']['breakdowns']

      data['reimbursements']['breakdowns'].each do |reimb|
        reimbursements[reimb['category']] += reimb['amount'].to_f
      end
    end

    {
      total: reimbursements.values.sum,
      breakdowns: reimbursements.map { |cat, amt| { category: cat, amount: amt } }
    }
  end

  def build_employee_summary(items)
    return { count: 0 } if items.empty?

    wages = build_wages_summary(items)
    deductions = build_deductions_summary(items)
    additions = build_additions_summary(items)
    reimbursements = build_reimbursements_summary(items)
    taxes = build_taxes_summary(items)
    employer_fringe = build_employer_fringe_summary(items)

    {
      count: items.count,
      wages: wages,
      deductions: deductions,
      additions: additions,
      reimbursements: reimbursements,
      taxes: taxes,
      net_pay: items.sum { |item| item.line_item_data['net_pay'].to_f },
      employer_fringe: employer_fringe
    }
  end

  def build_deductions_summary(items)
    deductions = Hash.new(0)

    items.each do |item|
      data = item.line_item_data
      next unless data['deductions'] && data['deductions']['breakdowns']

      data['deductions']['breakdowns'].each do |ded|
        category = map_deduction_category(ded['category'], data)
        deductions[category] += ded['amount'].to_f
      end
    end

    total = deductions.values.sum
    {
      total: total,
      breakdowns: deductions.map { |cat, amt| { category: cat, type: 'union', amount: amt } }
    }
  end

  def map_deduction_category(category, data)
    union_code = get_union_code_from_data(data)
    return category unless union_code

    case category
    when 'Union Dues'
      "#{union_code}-Dues"
    when 'Health Fund'
      "#{union_code}-Health"
    when '401k'
      "#{union_code}-401K"
    else
      category
    end
  end

  def get_union_code_from_data(data)
    department = data['department']
    return nil if department.nil? || department == 'Non-Union'

    union = Union.find_by(name: department)
    union&.code
  end

  def build_vendor_summary(items)
    build_vendor_contractor_summary(items)
  end

  def build_contractor_summary(items)
    build_vendor_contractor_summary(items)
  end

  def build_vendor_contractor_summary(items)
    return {} if items.empty?

    items_count = items.count
    items_summary = build_items_summary(items)
    payees_info = build_payees_info(items)

    {
      count: items_count,
      items: {
        total: items_summary.values.sum,
        breakdowns: items_summary.map { |cat, amt| { category: cat, amount: amt } }
      },
      employer_fringe: build_employer_fringe_summary(items),
      payees: payees_info
    }
  end

  def build_items_summary(items)
    items_hash = Hash.new(0)

    items.each do |item|
      data = item.line_item_data
      items_hash['Fee'] += data['net_pay'].to_f
    end

    items_hash
  end

  def map_fringe_category(category, union_name)
    return category unless union_name

    union = Union.find_by(name: union_name)
    union_code = union&.code
    return category unless union_code

    case category
    when 'Health fund'
      "#{union_code}-Health"
    when 'Pension'
      "#{union_code}-Pension"
    when '401K', 'Employer 401K'
      "#{union_code}-401K"
    else
      category
    end
  end

  def build_employer_fringe_summary(items)
    fringes = []

    items.each do |item|
      next unless item.line_item_data.is_a?(Hash)

      data = item.line_item_data
      employer_fringe = data['employer_fringe']
      next unless employer_fringe.is_a?(Hash)

      breakdowns = employer_fringe['breakdowns']
      next unless breakdowns.is_a?(Array)

      breakdowns.each do |fringe|
        next unless fringe.is_a?(Hash) && fringe['category'] && fringe['amount']

        category = map_fringe_category(fringe['category'], fringe['union_name'])
        amount = fringe['amount'].to_f

        type = if fringe['category'] == 'Greenroom fee'
                 'fee'
               elsif fringe['union_name'].nil?
                 'tax'
               else
                 'union'
               end

        existing = fringes.find { |f| f[:category] == category }
        if existing
          existing[:amount] += amount
        else
          fringes << { category: category, amount: amount, type: type }
        end
      end
    end

    total = fringes.sum { |f| f[:amount] }
    {
      total: total,
      breakdowns: fringes
    }
  end

  # Todo Fix this method
  def build_payees_info(items)
    items.filter_map do |item|
      data = item.line_item_data
      payee_id = data['payee_id']
      payee = Payee.find_by(id: payee_id)
      next unless payee

      # tax_profile = payee.tax_profile
      # ssn_ein = if tax_profile&.w9_data
      #             tax_profile.w9_data['ssn'] || tax_profile.w9_data['ein']
      #           elsif tax_profile&.w4_data
      #             tax_profile.w4_data['ssn']
      #           end

      {
        name: data['full_name'] || data['name'],
        amount: data['net_pay'].to_f
        # ssn_ein: ssn_ein
      }
    end
  end

  def build_combined_deductions_additions(items)
    combined = Hash.new(0)

    items.each do |item|
      data = item.line_item_data

      # Add deductions
      if data['deductions'] && data['deductions']['breakdowns']
        data['deductions']['breakdowns'].each do |ded|
          category = map_deduction_category(ded['category'], data)
          combined[category] += ded['amount'].to_f
        end
      end

      # Add additions
      next unless data['additions'] && data['additions']['breakdowns']

      data['additions']['breakdowns'].each do |add|
        combined[add['category']] += add['amount'].to_f
      end
    end

    {
      total: combined.values.sum,
      breakdowns: combined
    }
  end
end
