class TaxFiling < ApplicationRecord
  belongs_to :company

  validates :filing_type, presence: true, inclusion: { in: %w[q1 q2 q3 q4 annual january february march april may june july august september october november december] }
end
