# frozen_string_literal: true

class UnionRuleParser
  class UnknownUnionError < StandardError; end

  PARSER_REGISTRY = {
    'AEA' => {
      'Production' => 'Aea::ProductionParser',
      'Production Contract' => 'Aea::ProductionParser',
      'Development' => 'Aea::DevelopmentParser',
      'Development Agreement' => 'Aea::DevelopmentParser'
    },
    'ATPAM' => {
      'Broadway' => 'Atpam::BroadwayParser',
      'Development' => 'Atpam::DevelopmentParser',
      'Development Agreement' => 'Atpam::DevelopmentParser'
    }
  }.freeze

  def self.for(union_code:, agreement_type:)
    union_parsers = PARSER_REGISTRY[union_code]
    raise UnknownUnionError, "No parser registered for union: #{union_code}" unless union_parsers

    parser_class_name = union_parsers[agreement_type]
    raise UnknownUnionError, "No parser for #{union_code} agreement: #{agreement_type}" unless parser_class_name

    parser_class_name.constantize
  end

  def initialize(rule_version, options = {})
    @rule_version = rule_version
    @rule_data = rule_version.rule_data || {}
    @options = options
  end

  # --- Minimum Wage ---
  def weekly_minimum(level: nil)
    raise NotImplementedError, "#{self.class}#weekly_minimum"
  end

  # --- Benefits / Deductions ---
  def dues_rate
    raise NotImplementedError, "#{self.class}#dues_rate"
  end

  def health_fund_rate
    raise NotImplementedError, "#{self.class}#health_fund_rate"
  end

  def pension_rate
    raise NotImplementedError, "#{self.class}#pension_rate"
  end

  def retirement_401k_rate(part: nil)
    nil
  end

  def annuity_rate
    nil
  end

  def vacation_rate
    nil
  end

  # --- Report Columns ---
  def report_columns
    raise NotImplementedError, "#{self.class}#report_columns"
  end

  def label_with_rate(name, rate_hash)
    return name unless rate_hash

    if rate_hash[:type] == :percentage
      "#{name} #{rate_hash[:rate]}%"
    elsif rate_hash[:type] == :flat_amount
      "#{name} $#{rate_hash[:rate].to_i}"
    else
      name
    end
  end

  # --- Categories ---
  def benefit_categories
    raise NotImplementedError, "#{self.class}#benefit_categories"
  end

  def deduction_categories
    raise NotImplementedError, "#{self.class}#deduction_categories"
  end

  def fringe_categories
    raise NotImplementedError, "#{self.class}#fringe_categories"
  end

  # --- Increments ---
  def weekly_increments
    @rule_data['Weekly Increments'] || {}
  end

  def non_weekly_compensation
    @rule_data['Non-Weekly Compensation'] || {}
  end

  def salary_adjustments
    @rule_data['Salary Adjustments'] || {}
  end

  # --- Salary Adjustments (for auto-population) ---
  # Returns an array of structured salary adjustment data that should be
  # auto-created for payroll employees under this union's rules.
  # Each entry: { category_code:, rate_type: (:percentage or :flat_amount), rate_value:, basis: }
  def parsed_salary_adjustments
    []
  end

  # --- Calculations ---
  def calculate_increment_amount(increment_type, actor_minimum: nil)
    increments = weekly_increments
    increment = increments[increment_type]
    return nil unless increment.is_a?(Hash)

    rule = increment['Rule']
    return increment['Amount']&.to_f if rule.blank?

    parse_rule_with_minimum(rule, actor_minimum)
  end

  def calculate_non_weekly_amount(total_rate, rule, earning_code)
    return nil if rule.to_s.downcase.include?('per performance') && earning_code == 'salary_rehearsal'

    parse_fraction_rule(rule, total_rate)
  end

  # --- Leave Policies ---
  def leave_policies
    @rule_data['Leave Policies'] || {}
  end

  protected

  attr_reader :rule_version, :rule_data, :options

  # --- Shared Parsing Helpers ---

  def parse_percentage(value)
    return nil if value.blank?

    match = value.to_s.match(/([\d.]+)%/)
    match ? match[1].to_f : nil
  end

  def parse_flat_amount(value)
    return nil if value.blank?

    match = value.to_s.match(/\$([\d,]+(?:\.\d+)?)/)
    match ? match[1].delete(',').to_f : nil
  end

  def parse_401k_part(value, part)
    return nil if value.blank? || part.blank?

    match = value.to_s.match(/([\d.]+)%\s*#{part}/i)
    match ? match[1].to_f : nil
  end

  def parse_rule_with_minimum(rule, actor_minimum)
    return nil unless actor_minimum

    case rule.to_s.downcase
    when /([\d.]+)%\s*of\s*actor\s*minimum/
      percentage = ::Regexp.last_match(1).to_f / 100.0
      (actor_minimum * percentage).round(2)
    when /([\d.]+)%\s*production\s*contract\s*salary/i
      percentage = ::Regexp.last_match(1).to_f / 100.0
      (actor_minimum * percentage).round(2)
    else
      nil
    end
  end

  def parse_fraction_rule(rule, total_rate)
    return nil unless total_rate

    case rule.to_s.downcase
    when %r{(\d+)/(\d+)th?\s+of\s+own\s+salary}
      numerator = ::Regexp.last_match(1).to_f
      denominator = ::Regexp.last_match(2).to_f
      (total_rate * numerator / denominator).round(2)
    else
      nil
    end
  end

  def deductions_section
    @rule_data['Deductions'] || {}
  end

  def employer_fringes_section
    @rule_data['Employer Fringes'] || {}
  end

  # Extract the value string from a structured rule entry (tries Rule, then Amount)
  def entry_value(entry)
    return nil unless entry.is_a?(Hash)

    entry['Rule'].presence || entry['Amount'].presence
  end

  def parse_pension_cap(value)
    return nil if value.blank?

    match = value.to_s.match(/cap\s*\$([\d,]+(?:\.\d+)?)/i)
    match ? match[1].delete(',').to_f : nil
  end
end
