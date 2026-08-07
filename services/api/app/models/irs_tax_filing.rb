class IrsTaxFiling < ApplicationRecord
  belongs_to :tax_form
  belongs_to :company

  validates :year, presence: true
  validates :status, presence: true
  validates :quarter, inclusion: { in: 1..4 }, allow_nil: true

  scope :q1, ->(year) { where(year:, quarter: 1) }
  scope :q2, ->(year) { where(year:, quarter: 2) }
  scope :q3, ->(year) { where(year:, quarter: 3) }
  scope :q4, ->(year) { where(year:, quarter: 4) }
  scope :yearly, ->(year) { where(year:, quarter: nil) }
end
