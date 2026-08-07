class AccessRole < ApplicationRecord
  # Validations
  validates :name, presence: true
  validates :role_type, presence: true, inclusion: { in: %w[admin employee] }
  validates :category, inclusion: { in: %w[union non-union], allow_nil: true }

  # Scopes
  scope :admin_roles, -> { where(role_type: 'admin') }
  scope :employee_roles, -> { where(role_type: 'employee') }
  scope :union_roles, -> { where(category: 'union') }
  scope :non_union_roles, -> { where(category: 'non-union') }
  scope :for_agreement, ->(agreement_type) { where('agreement_types @> ARRAY[?]::varchar[]', agreement_type) }

  # Associations
  belongs_to :union_association, class_name: 'Union', optional: true
  has_many :company_members
  has_many :user_profiles, through: :company_members, source: :profile
  has_many :union_rule_versions, dependent: :destroy

  # Check if role supports specific agreement type
  def supports_agreement?(agreement_type)
    agreement_types.include?(agreement_type)
  end
end
