module UnionRuleCalculator
  extend ActiveSupport::Concern

  def filter_union_roles_by_dramatic_config(union_roles)
    company = find_company
    return union_roles unless company

    dramatic = dramatic_agreement?(company)
    return union_roles unless dramatic

    union_roles
      .joins(:union_rule_versions)
      .where(union_rule_versions: { active: true })
      .where("union_rule_versions.rule_data ->> 'Weekly Minimum' IS NOT NULL")
      .distinct
  end

  private

  # ---------------------------
  # Rule Update Methods
  # ---------------------------

  def update_union_rule_amounts(rules)
    rules.each do |rule_version|
      parser = build_parser(rule_version)
      next unless parser

      rule_data  = rule_version.rule_data.deep_dup
      increments = rule_data['Weekly Increments'] || {}

      increments.each_value do |attrs|
        next unless valid_rule_attrs?(attrs)

        actor_minimum =
          if attrs['Rule'].match?(/production contract salary/i)
            get_production_actor_minimum(attrs['Type'])
          else
            get_actor_minimum_for_parser
          end

        amount = parser.send(
          :parse_rule_with_minimum,
          attrs['Rule'],
          actor_minimum
        )

        attrs['Amount'] = amount.to_s if amount
      end

      rule_version.update!(rule_data: rule_data)
    end
  end

  def update_non_weekly_compensation_rules(rules)
    total_hourly_rate = params.dig(:non_weekly_compensation_rules, :total_hourly_rate)
    earning_code      = params.dig(:non_weekly_compensation_rules, :earning_code)
    return unless total_hourly_rate && earning_code

    rules.each do |rule_version|
      parser = build_parser(rule_version)
      next unless parser

      rule_data    = rule_version.rule_data.deep_dup
      compensation = rule_data['Non-Weekly Compensation'] || {}

      compensation.each_value do |attrs|
        next unless valid_rule_attrs?(attrs)

        amount = parser.calculate_non_weekly_amount(
          total_hourly_rate,
          attrs['Rule'],
          earning_code
        )

        attrs['Amount'] = amount.to_s if amount
      end

      rule_version.update!(rule_data: rule_data)
    end
  end

  def update_salary_adjustment_rules(rules)
    actor_minimum = get_actor_minimum_for_parser

    rules.each do |rule_version|
      parser = build_parser(rule_version)
      next unless parser

      rule_data   = rule_version.rule_data.deep_dup
      adjustments = rule_data['Salary Adjustments'] || {}

      adjustments.each_value do |attrs|
        next unless valid_rule_attrs?(attrs)

        amount = parser.calculate_increment_amount(
          'salary_adjustment',
          actor_minimum: actor_minimum
        )

        attrs['Amount'] = amount.to_s if amount
      end

      rule_version.update!(rule_data: rule_data)
    end
  end

  # ---------------------------
  # Parser / Lookup Helpers
  # ---------------------------

  def build_parser(rule_version)
    union = @access_role.union_association

    UnionRuleParser
      .for(
        union_code: union.code,
        agreement_type: rule_version.agreement_type
      )
      .new(rule_version)
  rescue UnionRuleParser::UnknownUnionError
    nil
  end

  def get_actor_minimum_for_parser
    production_rule_for(
      role_name: "Actor (General Title)",
      agreement_type: company_union_config&.agreement_type
    )&.rule_data&.dig('Weekly Minimum')&.to_f
  end

  def get_production_actor_minimum(job_title)
    normalized_title = {
      'Stage Manager' => 'Production Stage Manager',
      'Assistant Stage Manager' => '1st Assistant Stage Manager'
    }.fetch(job_title, job_title)

    production_rule_for(
      role_name: normalized_title,
      agreement_type: 'Production'
    )&.rule_data&.dig('Weekly Minimum')&.to_f
  end

  # ---------------------------
  # Shared Finders
  # ---------------------------

  def production_rule_for(role_name:, agreement_type:)
    return unless company_union_config

    union = Union.find_by(name: company_union_config.union_name)
    return unless union

    role = AccessRole.find_by(
      union_association_id: union.id,
      name: role_name,
      agreement_type: agreement_type
    )
    return unless role

    role.union_rule_versions.active.find_by(agreement_type: agreement_type)
  end

  def find_company
    company_id = params[:company_id]

    if company_id
      Company.find_by(id: company_id)
    else
      Company.joins(:company_union_configuration).first
    end
  end

  def company_union_config
    @company_union_config ||= Current.company
      &.company_union_configuration
      &.find_by(id: params[:company_union_config_id])
  end

  def dramatic_agreement?(company)
    config = company
      .company_union_configuration
      .find_by(id: params[:company_union_config_id])

    config&.agreement_type_level == 'Dramatic'
  end

  # ---------------------------
  # Validation Helpers
  # ---------------------------

  def valid_rule_attrs?(attrs)
    attrs.is_a?(Hash) && attrs['Rule'].present?
  end
end
