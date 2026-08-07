class YearEndForm < ApplicationRecord
  belongs_to :payee

  validates :form_type, inclusion: { in: %w[W2 1099-NEC 1099-MISC] }
  validates :tax_year, presence: true, numericality: { greater_than: 1900 }
  validates :payee_id, uniqueness: { scope: %i[tax_year form_type] }

  scope :by_year, ->(year) { where(tax_year: year) }
  scope :by_form_type, ->(type) { where(form_type: type) }
  scope :issued, -> { where.not(issued_at: nil) }
  scope :pending, -> { where(issued_at: nil) }
end
