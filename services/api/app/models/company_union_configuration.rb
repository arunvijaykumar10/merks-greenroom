class CompanyUnionConfiguration < ApplicationRecord
  NON_UNION = 'non-union'.freeze
  UNION = 'union'.freeze

  # Valid agreement types - stored as direct values matching UnionRuleVersion.agreement_type
  # AEA: Production, Development
  # ATPAM: Broadway, Development
  AGREEMENT_TYPES = %w[Production Development Broadway].freeze

  belongs_to :company

  # Callbacks
  before_save :update_filling_status

  validates :union_type, presence: true, inclusion: { in: %w[union non-union] }
  validates :union_name, presence: true, if: -> { union_type == UNION }, on: :submit_for_review
  validates :agreement_type, presence: true, inclusion: { in: AGREEMENT_TYPES }, if: -> { union_type == UNION }, on: :submit_for_review
  validates :agreement_type_configuration, presence: true, if: lambda {
    union_type == UNION && %w[Production Development].include?(agreement_type)
  }, on: :submit_for_review
  validate :validate_agreement_configuration, if: -> { union_type == UNION }, on: :submit_for_review
  # Scopes
  scope :active, -> { where(active: true) }
  scope :by_agreement_type, ->(type) { where(agreement_type: type) }
  scope :approved, -> { where(approved: true) }
  scope :pending_approval, -> { where(approved: false) }

  def agreement_type_configuration=(value)
    @raw_config = value
    super
  end

  # Returns the agreement_type directly — it matches UnionRuleVersion.agreement_type
  def rule_agreement_type
    agreement_type
  end

  def calculate_increment_amount(_increment_type, rule)
    return nil unless union_type == UNION && agreement_type_configuration.present?

    actor_minimum = get_actor_minimum_wage
    return nil unless actor_minimum

    parser = build_parser
    return nil unless parser

    parser.send(:parse_rule_with_minimum, rule, actor_minimum)
  end

  def calculate_non_weekly_amount(total_hourly_rate, rule, earning_code)
    return nil unless union_type == UNION

    parser = build_parser
    return nil unless parser

    parser.calculate_non_weekly_amount(total_hourly_rate, rule, earning_code)
  end

  def get_actor_minimum_wage
    parser = build_parser_for_actor_role
    return nil unless parser

    level = agreement_type_configuration&.dig('musical_or_dramatic')
    parser.weekly_minimum(level: level)
  end

  private

  def build_parser
    union = Union.find_by(name: union_name)
    return nil unless union

    rule_version = find_any_active_rule_version(union)
    return nil unless rule_version

    UnionRuleParser.for(union_code: union.code, agreement_type: rule_version.agreement_type)
                   .new(rule_version)
  rescue UnionRuleParser::UnknownUnionError
    nil
  end

  def build_parser_for_actor_role
    union = Union.find_by(name: union_name)
    return nil unless union

    actor_role = AccessRole.find_by(union_association_id: union.id, name: 'Actor (General Title)')
    return nil unless actor_role

    mapped_type = rule_agreement_type
    return nil unless mapped_type

    rule_version = UnionRuleVersion.current_rule(
      union: union,
      access_role: actor_role,
      agreement_type: mapped_type
    )
    return nil unless rule_version

    UnionRuleParser.for(union_code: union.code, agreement_type: rule_version.agreement_type)
                   .new(rule_version)
  rescue UnionRuleParser::UnknownUnionError
    nil
  end

  def find_any_active_rule_version(union)
    mapped_type = rule_agreement_type
    return nil unless mapped_type

    UnionRuleVersion.active
                    .where(union_association_id: union.id)
                    .where(agreement_type: mapped_type)
                    .order(:effective_from)
                    .last
  end

  def update_filling_status
    if union_type == NON_UNION
      required_fields = [:union_type]
      filled_fields = required_fields.count { |field| self[field].present? }
      required_fields = required_fields.length
    elsif union_type == UNION
      required_fields = %i[union_type union_name agreement_type]

      union = Union.find_by(name: union_name) if union_name.present?
      required_fields << :agreement_type_level if union&.code == 'AEA'

      filled_fields = required_fields.count { |field| self[field].present? }

      if %w[Production Development].include?(agreement_type)
        config_fields = AgreementTypeConfiguration.required_fields_for(agreement_type, agreement_type_level: agreement_type_level)
        config = agreement_type_configuration || {}
        filled_config_fields = config_fields.count do |field|
          next true if field == :agreement_type_level && agreement_type_level.present?

          config[field.to_s].present? || config[field].present?
        end

        total_required = required_fields.length + config_fields.length
        filled_fields += filled_config_fields
        required_fields = total_required
      else
        required_fields = required_fields.length
      end
    else
      required_fields = [:union_type]
      filled_fields = required_fields.count { |field| self[field].present? }
      required_fields = required_fields.length
    end

    self.filling_status = case filled_fields
                          when 0
                            'incomplete'
                          when required_fields
                            'complete'
                          else
                            'partially_complete'
                          end
  end

  def validate_agreement_configuration
    return unless @raw_config && agreement_type

    begin
      case agreement_type
      when 'Production'
        AgreementTypeConfiguration::ProductionConfig[@raw_config.with_indifferent_access]
      when 'Development'
        AgreementTypeConfiguration::DevelopmentConfig[@raw_config.with_indifferent_access]
      when 'Broadway'
        nil # No additional configuration needed for ATPAM Broadway
      else
        nil
      end
    rescue Dry::Types::SchemaError => e
      errors.add(:agreement_type_configuration, "invalid configuration: #{e.message}")
    rescue Dry::Types::ConstraintError => e
      errors.add(:agreement_type_configuration, "constraint violation: #{e.message}")
    rescue Dry::Types::MissingKeyError => e
      errors.add(:agreement_type_configuration, e.message)
    end
  end
end
