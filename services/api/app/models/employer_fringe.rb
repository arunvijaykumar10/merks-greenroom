class EmployerFringe < ApplicationRecord
  belongs_to :payroll_line_item

  CALCULATION_BASIS = %w[gross_wages base_rate flat_amount employee_tax_match].freeze
  SOURCES = %w[internal checkhq].freeze

  validates :calculation_basis, inclusion: { in: CALCULATION_BASIS }
  validates :source, inclusion: { in: SOURCES }
  validates :rate, presence: true, numericality: { greater_than_or_equal_to: 0 }
  validate :rate_validation_by_calculation_basis

  private

  def rate_validation_by_calculation_basis
    return unless calculation_basis != 'employee_tax_match' && rate <= 0

    errors.add(:rate, 'must be greater than 0')
  end

  before_save :calculate_amount

  def calculate_amount
    payrollable = payroll_line_item.payrollable

    case calculation_basis
    when 'gross_wages'
      base_amount = get_gross_wages(payrollable)
      self.calculated_amount = (base_amount * rate / 100).round(2)
    when 'base_rate'
      base_amount = get_base_rate(payrollable)
      self.calculated_amount = (base_amount * rate / 100).round(2)
    when 'flat_amount'
      self.calculated_amount = rate # rate is the flat amount
    when 'employee_tax_match'
      # Match employee's tax contribution
      self.calculated_amount = get_employee_tax_amount
    else
      self.calculated_amount = 0.0
    end
  end

  def get_gross_wages(payrollable)
    case payrollable
    when PayrollEmployee
      payrollable.total_gross_wages || 0.0
    when PayrollThirdParty
      # For contractors, use the calculated amount or amount
      payrollable.calculated_amount || payrollable.amount || 0.0
    when PayrollOneTimePayee
      payrollable.amount || 0.0
    else
      0.0
    end
  end

  def get_base_rate(payrollable)
    case payrollable
    when PayrollEmployee
      payrollable.gross_base || 0.0
    when PayrollThirdParty
      payrollable.amount || 0.0
    when PayrollOneTimePayee
      payrollable.amount || 0.0
    else
      0.0
    end
  end

  # TODO: delete this method
  def get_employee_tax_amount
    0.0
  end
end
