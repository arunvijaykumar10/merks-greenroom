class FringeCost < ApplicationRecord
  include Discard::Model

  belongs_to :payroll_line_item

  validates :category, presence: true
  validates :amount, numericality: { greater_than: 0 }, allow_nil: true
  validates :category, inclusion: { in: %w[vacation workers_comp payroll_fee] }

  before_validation :set_default_amount

  private

  def set_default_amount
    self.amount ||= 0
  end

  before_validation :set_default_amount

  def set_default_amount
    self.amount ||= 0
  end

  scope :by_category, ->(category) { where(category: category) }
end
