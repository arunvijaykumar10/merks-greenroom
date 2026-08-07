class TaxWithholding < ApplicationRecord
  include Discard::Model

  belongs_to :payroll_line_item
  has_one :payroll_employee, through: :payroll_line_item, source: :payrollable, source_type: 'PayrollEmployee'

  validates :jurisdiction, :tax_type, presence: true
  validates :amount, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true

  before_validation :set_default_amount

  private

  def set_default_amount
    self.amount ||= 0
  end

  scope :federal, -> { where(jurisdiction: 'FED') }
  scope :state, -> { where.not(jurisdiction: 'FED') }
end
