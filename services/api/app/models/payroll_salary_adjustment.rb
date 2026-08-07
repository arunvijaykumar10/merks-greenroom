class PayrollSalaryAdjustment < ApplicationRecord
  belongs_to :payroll_line_item
  belongs_to :payroll_employee
  belongs_to :salary_adjustment_category
  has_many :payroll_increments, dependent: :nullify

  validates :rate, :units, presence: true
  validates :rate, numericality: true
  validates :units, numericality: true

  before_save :calculate_amount
  after_destroy :recalculate_payroll_employee
  after_save :recalculate_payroll_employee

  def positive_rate?
    rate.positive?
  end

  def negative_rate?
    rate.negative?
  end

  private

  def calculate_amount
    self.amount = (rate || 0) * (units || 1.0)
  end

  def recalculate_payroll_employee
    payroll_employee = payroll_line_item.payrollable
    payroll_employee.recalculate! if payroll_employee.is_a?(PayrollEmployee)
  end
end
