class PayrollAllowance < ApplicationRecord
  belongs_to :payroll_line_item
  belongs_to :payroll_employee

  validates :allowance_type, presence: true
  validates :amount, numericality: { greater_than: 0 }, allow_nil: true

  before_validation :set_default_amount

  private

  def set_default_amount
    self.amount ||= 0
  end

  before_validation :set_default_amount

  def set_default_amount
    self.amount ||= 0
  end

  scope :by_type, ->(type) { where(allowance_type: type) }
end
