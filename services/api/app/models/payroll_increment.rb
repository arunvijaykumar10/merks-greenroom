class PayrollIncrement < ApplicationRecord
  belongs_to :payroll_line_item
  belongs_to :payroll_employee
  belongs_to :salary_adjustment_type, class_name: 'SalaryAdjustmentCategory', optional: true

  validates :increment_type, :rate, presence: true
  validates :rate, numericality: { greater_than_or_equal_to: 0 }
  validates :amount, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
  validates :units, numericality: { greater_than: 0 }

  before_validation :set_defaults
  before_validation :calculate_amount
  after_destroy :recalculate_payroll_employee
  after_save :recalculate_payroll_employee

  private

  def set_defaults
    self.rate ||= 0.0
    self.units ||= 1.0
    self.amount ||= 0.0
  end

  def calculate_amount
    self.amount = ((rate || 0) * (units || 1.0)).round(2)
  end

  def recalculate_payroll_employee
    payroll_employee.recalculate!
  end
end
