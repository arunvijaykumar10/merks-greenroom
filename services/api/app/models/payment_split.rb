class PaymentSplit < ApplicationRecord
  include Discard::Model

  belongs_to :payroll_line_item
  belongs_to :vendor, optional: true

  validates :amount, numericality: { greater_than: 0 }, allow_nil: true
  validates :percentage, numericality: { greater_than: 0, less_than_or_equal_to: 100 }, allow_nil: true

  before_validation :set_default_amount
  before_save :calculate_amount_from_percentage

  private

  def set_default_amount
    self.amount ||= 0
  end

  def calculate_amount_from_percentage
    return unless percentage.present? && payroll_line_item.present?

    self.amount = (payroll_line_item.net_pay * percentage / 100).round(2)
  end
end
