# frozen_string_literal: true

module Aea
  class BaseParser < UnionRuleParser
    UNION_CODE = 'AEA'

    def dues_rate
      entry = deductions_section['Dues']
      value = entry_value(entry)
      percentage = parse_percentage(value)
      return nil unless percentage

      { rate: percentage, type: :percentage, basis: 'gross_wages' }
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

      cap = parse_pension_cap(value)
      { rate: percentage, type: :percentage, basis: 'gross_wages', cap: cap }
    end

    def retirement_401k_rate(part: nil)
      if part == 'employer'
        entry = employer_fringes_section['401K']
        value = entry_value(entry)
        return nil if value.blank?

        rate = parse_401k_part(value, 'employer') || parse_percentage(value)
        return nil unless rate

        { rate: rate, type: :percentage, basis: 'base_rate' }
      else
        entry = deductions_section['401K']
        value = entry_value(entry)
        return nil if value.blank?

        rate = if part.present?
                 parse_401k_part(value, part)
               else
                 parse_percentage(value)
               end
        return nil unless rate

        { rate: rate, type: :percentage, basis: 'base_rate' }
      end
    end

    def report_columns
      columns = []
      columns << { key: :dues, label: label_with_rate('Dues', dues_rate), source: :deduction, category: "#{UNION_CODE}-Dues" }
      columns << { key: :health, label: label_with_rate('Health', health_fund_rate), source: :employer_fringe, category: "#{UNION_CODE}-Health" } if health_fund_rate
      columns << { key: :pension, label: label_with_rate('Pension', pension_rate), source: :employer_fringe, category: "#{UNION_CODE}-Pension" } if pension_rate

      employer_401k_entry = employer_fringes_section['401K']
      employee_401k_entry = deductions_section['401K']
      
      if entry_value(employer_401k_entry).present? || entry_value(employee_401k_entry).present?
        if entry_value(employer_401k_entry).present?
          employer_rate = retirement_401k_rate(part: 'employer')
          columns << { key: :employer_401k, label: label_with_rate('Employer 401K', employer_rate), source: :employer_fringe, category: "#{UNION_CODE}-401K" }
        end

        if entry_value(employee_401k_entry).present?
          employee_rate = retirement_401k_rate(part: 'employee')
          columns << { key: :employee_401k, label: label_with_rate('Employee 401K', employee_rate), source: :deduction, category: "#{UNION_CODE}-401K" }
        end

        columns << { key: :deferral_rate, label: 'Deferral Rate', source: :meta }
      end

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
      employer_401k = entry_value(employer_fringes_section['401K'])
      cats << "#{UNION_CODE}-401K" if employer_401k.present?
      cats
    end

    def benefit_categories
      deduction_categories + fringe_categories
    end
  end
end
