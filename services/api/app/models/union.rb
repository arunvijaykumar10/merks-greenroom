class Union < ApplicationRecord
  validates :name, presence: true

  has_many :union_rule_versions, foreign_key: :union_association_id, dependent: :destroy
  has_many :union_summaries, dependent: :destroy
  has_many :payroll_union_line_items, foreign_key: :union_association_id, dependent: :destroy
end
