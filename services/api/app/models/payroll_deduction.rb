class PayrollDeduction < ApplicationRecord
  DEDUCTION_CATEGORIES = %w[pre_tax post_tax benefit].freeze
  DEDUCTION_TYPES = %w[401k health_insurance union_dues agent_fee manager_fee child_trust federal_tax state_tax
                       social_security medicare pension].freeze
  SOURCES = %w[default custom].freeze

  belongs_to :payroll_line_item
  belongs_to :payroll_employee

  validates :deduction_category, :deduction_type, :rate, :source, presence: true
  validates :deduction_category, inclusion: { in: DEDUCTION_CATEGORIES }
  validates :source, inclusion: { in: SOURCES }
  validates :rate, numericality: true
  validates :amount, numericality: { greater_than_or_equal_to: 0 }, allow_nil: true
  validate :ensure_positive_gross_wages

  before_validation :calculate_amount
  before_destroy :prevent_default_delete

  scope :pre_tax, -> { where(deduction_category: 'pre_tax') }
  scope :post_tax, -> { where(deduction_category: 'post_tax') }

  def pre_tax?
    deduction_category == 'pre_tax'
  end

  def post_tax?
    deduction_category == 'post_tax'
  end

  private

  def calculate_amount
    return unless rate && payroll_employee

    if percentage_based?
      # Agent/Manager fees are calculated during payroll calculation, not here
      if %w[agent_fee manager_fee].include?(deduction_type)
        # Amount will be set by PayrollEmployee#calculate_commission_deductions
        return
      end

      base = payroll_employee.gross_base || payroll_employee.base_rate || 0
      return self[:amount] = 0 if base <= 0

      # Union dues and other deductions use full calculation base
      increments = payroll_employee.total_increments || 0
      adjustments = payroll_employee.total_salary_adjustments || 0
      calculation_base = base + increments + adjustments

      self[:amount] = [(calculation_base * rate / 100).round(2), 0].max
    else
      # For flat-rate deductions, multiply rate by units
      deduction_units = units || 1.0
      self[:amount] = [(rate.to_f * deduction_units).round(2), 0].max
    end
  end

  def percentage_based?
    return true if %w[401k agent_fee manager_fee child_trust].include?(deduction_type)
    return true if deduction_type&.end_with?('-Dues') # Union dues like AEA-Dues, IATSE-Dues

    false
  end

  def prevent_default_delete
    return unless source == 'default'

    errors.add(:base, 'Cannot delete default deduction')
    throw(:abort)
  end

  def ensure_positive_gross_wages
    return unless payroll_employee && amount
    return if %w[agent_fee manager_fee].include?(deduction_type) # Skip for commission fees
    return if payroll_employee.instance_variable_get(:@skip_deduction_validation) # Skip during recalculation

    # Use total_gross_wages if available, otherwise calculate
    total_gross = payroll_employee.total_gross_wages ||
                  ((payroll_employee.gross_base || payroll_employee.base_rate || 0) +
                  (payroll_employee.total_increments || 0) +
                  (payroll_employee.total_salary_adjustments || 0))

    return if total_gross <= 0 # Skip validation if no gross wages

    # Check if there are agent/manager fees
    agent_manager_deductions = payroll_employee.payroll_deductions
                                               .where(deduction_type: %w[agent_fee manager_fee])

    # Calculate priority deductions (excluding agent/manager fees)
    priority_deductions = payroll_employee.payroll_deductions
                                          .where.not(id: id)
                                          .where.not(deduction_type: %w[agent_fee manager_fee])
                                          .sum(:amount) + amount

    if agent_manager_deductions.exists?
      # If agent/manager fees exist, ensure they can have minimum $1 each
      min_commission_total = agent_manager_deductions.count * 1.0
      max_allowed_deductions = total_gross - min_commission_total

      if priority_deductions > max_allowed_deductions
        errors.add(:amount, "would leave insufficient funds for agent/manager fees (minimum $#{min_commission_total.to_i} required)")
      end
    elsif priority_deductions > total_gross
      # No agent/manager fees, just check against gross wages
      errors.add(:amount, 'would result in negative gross wages (priority deductions exceed gross wages)')
    end
  end
end
