json.unions @unions do |union|
  json.id union.id
  json.name union.name
  json.code union.code
  json.available_agreement_types union.union_rule_versions.active.distinct.pluck(:agreement_type)
  json.available_levels_by_agreement do
    union.union_rule_versions.active
         .where.not(level: nil)
         .pluck(:agreement_type, :level)
         .uniq
         .group_by(&:first)
         .transform_values { |pairs| pairs.map(&:last).uniq }
         .each do |agreement_type, levels|
           json.set! agreement_type, levels
    end
  end
  json.created_at union.created_at
  json.updated_at union.updated_at
end
