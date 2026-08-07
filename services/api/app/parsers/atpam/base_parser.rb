# frozen_string_literal: true

module Atpam
  class BaseParser < UnionRuleParser
    UNION_CODE = 'ATPAM'

    def weekly_minimum(level: nil)
      rule_data['Weekly Minimum']&.to_f
    end

    def dues_rate
      entry = deductions_section['Dues']
      value = entry_value(entry)
      percentage = parse_percentage(value)
      return nil unless percentage

      { rate: percentage, type: :percentage, basis: 'salary_plus_vacation' }
    end

    def health_fund_rate
      entry = employer_fringes_section['Health']
      value = entry_value(entry)
      amount = parse_flat_amount(value)
      return nil unless amount

      { rate: amount, type: :flat_amount }
    end

    def pension_rate
      entry = employer_fringes_section['Pension']
      value = entry_value(entry)
      percentage = parse_percentage(value)
      return nil unless percentage

      { rate: percentage, type: :percentage, basis: 'salary_plus_vacation', cap: nil }
    end

    def annuity_rate
      entry = employer_fringes_section['Annuity'] || employer_fringes_section['Annuity ']
      value = entry_value(entry)
      percentage = parse_percentage(value)
      return nil unless percentage

      { rate: percentage, type: :percentage, basis: 'salary_plus_vacation' }
    end

    def vacation_rate
      adjustments = salary_adjustments
      vacation = adjustments['Vacation']
      return nil unless vacation.is_a?(Hash)

      # Broadway stores percentage in 'Rule', Development may store it in 'Amount'
      percentage = parse_percentage(vacation['Rule']) || parse_percentage(vacation['Amount'])
      return nil unless percentage

      { rate: percentage, type: :percentage, basis: 'base_salary' }
    end

    def parsed_salary_adjustments
      adjustments = []
      vac = vacation_rate
      if vac
        adjustments << {
          category_code: 'VAC_PAY',
          rate_type: vac[:type],
          rate_value: vac[:rate],
          basis: vac[:basis]
        }
      end
      adjustments
    end

    def salary_adjustments
      rule_data['Salary Adjustments'] || {}
    end

    def weekly_increments
      {} # ATPAM has no weekly increments
    end

    def non_weekly_compensation
      {} # ATPAM has no non-weekly compensation
    end

    def report_columns
      columns = []
      columns << { key: :dues, label: label_with_rate('Dues', dues_rate), source: :deduction, category: "#{UNION_CODE}-Dues" }
      columns << { key: :pension, label: label_with_rate('Pension', pension_rate), source: :employer_fringe, category: "#{UNION_CODE}-Pension" }
      columns << { key: :health, label: label_with_rate('Health', health_fund_rate), source: :employer_fringe, category: "#{UNION_CODE}-Health" }
      columns << { key: :annuity, label: label_with_rate('Annuity', annuity_rate), source: :employer_fringe, category: "#{UNION_CODE}-Annuity" } if annuity_rate

      k401_entry = deductions_section['401K']
      if entry_value(k401_entry).present?
        employee_rate = retirement_401k_rate(part: 'employee')
        columns << { key: :employee_401k, label: label_with_rate('Employee 401K', employee_rate), source: :deduction, category: "#{UNION_CODE}-401K" } if employee_rate
      end

      columns << { key: :deferral_rate, label: 'Deferral Rate', source: :meta }
      columns
    end

    def deduction_categories
      cats = ["#{UNION_CODE}-Dues"]
      k401_entry = deductions_section['401K']
      cats << "#{UNION_CODE}-401K" if entry_value(k401_entry).present?
      cats
    end

    def fringe_categories
      cats = []
      cats << "#{UNION_CODE}-Health" if employer_fringes_section['Health'].present?
      cats << "#{UNION_CODE}-Pension" if employer_fringes_section['Pension'].present?
      annuity_entry = employer_fringes_section['Annuity'] || employer_fringes_section['Annuity ']
      cats << "#{UNION_CODE}-Annuity" if annuity_entry.present?
      cats
    end

    def benefit_categories
      deduction_categories + fringe_categories
    end
  end
end
