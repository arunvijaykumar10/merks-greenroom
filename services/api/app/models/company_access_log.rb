class CompanyAccessLog < ApplicationRecord
  belongs_to :user_profile
  belongs_to :company

  # Validations for data integrity
  validates :action_type, presence: true, inclusion: { in: %w[login switch_company view_dashboard logout] }
end
