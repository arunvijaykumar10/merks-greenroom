class UnionRuleVersion < ApplicationRecord
  include Discard::Model

  belongs_to :union_association, class_name: 'Union'
  belongs_to :access_role

  validates :agreement_type, :effective_from, presence: true

  scope :active, -> { kept.where(active: true) }
  scope :effective_on, lambda { |date|
    where('effective_from <= ? AND (effective_until IS NULL OR effective_until >= ?)', date, date)
  }
  scope :for_agreement, ->(agreement_type) { where(agreement_type: agreement_type) }
  scope :for_rule_type, ->(rule_type) { where(rule_type: rule_type) }

  scope :for_level, ->(level) { where(level: level) }

  # Get job titles grouped by union and agreement type
  def self.job_titles_by_union_and_agreement
    active.joins(:union_association, :access_role)
          .group('unions.name', 'union_rule_versions.agreement_type')
          .pluck('unions.name', 'union_rule_versions.agreement_type', 'access_roles.name')
          .group_by { |union_name, agreement_type, _| [union_name, agreement_type] }
          .transform_values { |records| records.map(&:last).uniq }
          .transform_keys { |key| { union: key[0], agreement_type: key[1] } }
  end

  # Find current rule for specific criteria
  def self.current_rule(union:, access_role:, agreement_type:, level: nil, date: Date.current)
    scope = active
            .where(union_association_id: union.id, access_role: access_role, agreement_type: agreement_type)
            .effective_on(date)

    scope = scope.where(level: level) if level.present?

    scope.order(:effective_from).last
  end
end
