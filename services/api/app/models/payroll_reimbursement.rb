class PayrollReimbursement < ApplicationRecord
  belongs_to :payroll_line_item
  belongs_to :reimbursable, polymorphic: true
  has_one_attached :document

  validates :reimbursement_type, presence: true
  validates :amount, numericality: { greater_than: 0 }, allow_nil: true

  before_validation :set_default_amount

  private

  def set_default_amount
    self.amount ||= 0
  end

  scope :by_type, ->(type) { where(reimbursement_type: type) }
end
