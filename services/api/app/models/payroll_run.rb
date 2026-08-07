class PayrollRun < ApplicationRecord
  include Discard::Model
  include OnboardingStageable
  include PayrollConstants

  ELIGIBLE_PAYEE_TYPES = %w[employee loanout].freeze
  JOB_START_DATE_CONDITION = 'job_start_date IS NULL OR job_start_date <= ?'.freeze

  belongs_to :company
  belongs_to :payroll_config
  belongs_to :related_payroll, class_name: 'PayrollRun', optional: true
  belongs_to :adjusts_for, class_name: 'PayrollRun', optional: true
  has_many :payroll_employees, dependent: :destroy
  has_many :employee_line_items, through: :payroll_employees, source: :payroll_line_items
  has_many :third_party_line_items, through: :payroll_third_parties, source: :payroll_line_items
  has_many :one_time_payee_line_items, through: :payroll_one_time_payees, source: :payroll_line_items
  has_many :payroll_third_parties, dependent: :destroy
  has_many :payroll_one_time_payees
  has_many :payroll_union_line_items, dependent: :destroy
  has_one :payroll_summary, dependent: :destroy

  # Virtual association for backward compatibility
  def payroll_line_items
    employee_ids = payroll_employees.ids
    third_party_ids = payroll_third_parties.ids
    one_time_payee_ids = payroll_one_time_payees.ids

    PayrollLineItem.where(
      "(payrollable_type = 'PayrollEmployee' AND payrollable_id IN (?)) OR " \
      "(payrollable_type = 'PayrollThirdParty' AND payrollable_id IN (?)) OR " \
      "(payrollable_type = 'PayrollOneTimePayee' AND payrollable_id IN (?))",
      employee_ids.any? ? employee_ids : [0],
      third_party_ids.any? ? third_party_ids : [0],
      one_time_payee_ids.any? ? one_time_payee_ids : [0]
    )
  end
  has_many :correction_payrolls, class_name: 'PayrollRun', foreign_key: 'related_payroll_id'
  has_many :adjustment_runs, class_name: 'PayrollRun', foreign_key: 'adjusts_for_id'

  validates :status, inclusion: { in: VALID_PAYROLL_STATUSES }
  validates :payroll_type, inclusion: { in: VALID_PAYROLL_TYPES }
  validates :frequency, inclusion: { in: VALID_PAY_FREQUENCIES }, allow_nil: true
  validates :purpose, presence: true, if: :requires_purpose?
  validate :validate_off_cycle_options, if: :off_cycle?

  # Status predicates (Ruby 3.4.5 endless methods)
  def draft? = status == 'draft'
  def pending? = status == 'pending'
  def submitted? = status == 'pending'
  def processing? = status == 'processing'
  def paid? = status == 'paid'
  def partially_paid? = status == 'partially_paid'

  # Status transition methods
  def submit_for_approval!
    raise ArgumentError, "Cannot submit payroll run from #{status} status" unless draft?

    update!(status: 'pending')
  end

  def start_processing!
    raise ArgumentError, "Cannot start processing payroll run from #{status} status" unless pending?

    update!(status: 'processing')
  end

  def mark_as_paid!
    raise ArgumentError, "Cannot mark payroll run as paid from #{status} status" unless processing?

    update!(status: 'paid')
  end

  def mark_as_partially_paid!
    raise ArgumentError, "Cannot mark payroll run as partially paid from #{status} status" unless processing?

    update!(status: 'partially_paid')
  end

  # Predicate methods (Ruby 3.4.5 endless methods)
  def adjustment_run? = is_adjustment_run?
  def can_be_adjusted? = payroll_config&.same_week? && paid?
  def locked? = payroll_config&.in_arrears? && paid?
  def can_run_correction? = paid?

  # Payroll type predicates
  def off_cycle? = payroll_type == 'off_cycle'
  def regular? = payroll_type == 'regular'

  # Off-cycle option accessors
  def force_supplemental_withholding?
    off_cycle? && off_cycle_options&.dig('force_supplemental_withholding') == true
  end

  def apply_benefits?
    off_cycle? && off_cycle_options&.dig('apply_benefits') == true
  end

  def apply_post_tax_deductions?
    off_cycle? && off_cycle_options&.dig('apply_post_tax_deductions') == true
  end

  # Off-cycle period availability
  def self.available_periods_for_off_cycle(company)
    # Check if payroll config start date is before company creation (retroactive project)
    allow_all_periods = company.payroll_config&.start_date.present? &&
                        company.created_at.present? &&
                        company.payroll_config.start_date.to_date < company.created_at.to_date

    if allow_all_periods
      # Return all periods irrespective of payroll status
      company.payroll_runs
             .where(payroll_type: 'regular')
             .select(:period_start, :period_end, :id, :status)
             .order(period_end: :desc)
             .distinct
    else
      # Only return periods with paid or partially_paid regular payrolls
      company.payroll_runs
             .where(payroll_type: 'regular')
             .where(status: %w[paid partially_paid])
             .select(:period_start, :period_end, :id, :status)
             .order(period_end: :desc)
             .distinct
    end
  end

  # Get employees already paid in this period (to exclude from off-cycle)
  def employees_paid_in_period
    return [] unless period_start && period_end && company

    company.payroll_runs
           .where(period_start: period_start, period_end: period_end)
           .where.not(id: id) # Exclude current payroll
           .joins(:payroll_employees)
           .pluck('payroll_employees.payee_id')
           .uniq
  end

  def find_missed_employees_for_correction
    return [] unless can_run_correction?

    # Get all payee IDs from this payroll run
    existing_payee_ids = payroll_employees.pluck(:payee_id)

    # Find eligible payees that were not included in this payroll
    company.payees.kept.where(payee_type: ELIGIBLE_PAYEE_TYPES)
           .where.not(id: existing_payee_ids)
           .includes(internal_payee_engagement: %i[payee_pay_rates payee_adjustments])
           .where(JOB_START_DATE_CONDITION, period_end)
           .select(&:onboarding_complete?)
  end

  validates :period_start, :period_end, :run_date, presence: true
  validate :unique_period_check
  validate :period_end_after_start
  # validate :run_date_not_before_period_end
  validate :no_existing_line_items, on: :create
  validate :eligible_payees_present, on: :create

  scope :for_company, ->(company) { where(company: company) }
  scope :for_period, ->(start_date, end_date) { where(period_start: start_date, period_end: end_date) }
  scope :regular, -> { where(payroll_type: 'regular') }
  scope :off_cycle, -> { where(payroll_type: 'off_cycle') }
  scope :by_type, ->(type) { where(payroll_type: type) }

  def calculate_totals!
    # Sum from employees only (they have the wage calculation fields)
    self.total_gross_wages = payroll_employees.sum(:total_gross_wages)
    self.total_deductions = payroll_employees.sum(:total_pre_tax_deductions) + payroll_employees.sum(:total_post_tax_deductions)
    self.total_taxes = payroll_employees.sum(:total_taxes)
    self.total_net_pay = payroll_employees.sum(:net_pay)
    self.checks_count = payroll_employees.count + payroll_third_parties.count + payroll_one_time_payees.count
    self.processing_fee = calculate_processing_fee
    self.postage_fee = calculate_postage_fee
    save!
  end

  # Calculation methods (Ruby 3.4.5 endless methods)
  def calculate_processing_fee = (total_gross_wages * 0.03).round(2)
  def calculate_postage_fee = checks_count * 0.55

  # Pattern matching for frequency-based hours
  def max_hours_for_frequency
    case frequency
    in 'weekly' then 40
    in 'biweekly' | 'bi_weekly' then 80
    else 40
    end
  end

  private

  def period_end_after_start
    return unless period_start && period_end

    # Allow same-day periods for off-cycle payrolls
    if off_cycle?
      errors.add(:period_end, 'cannot be before period start') if period_end < period_start
    elsif period_end <= period_start
      errors.add(:period_end, 'must be after period start')
    end
  end

  def run_date_not_before_period_end
    return unless period_end && run_date

    errors.add(:run_date, 'cannot be before period end') if run_date < period_end
  end

  def unique_period_check
    return if off_cycle? # Allow multiple off-cycle payrolls for same period
    return unless period_start && period_end && company_id

    existing = PayrollRun.where(
      company_id: company_id,
      period_start: period_start,
      period_end: period_end
    )

    existing = existing.where.not(id: id) if persisted?

    return unless existing.exists?

    errors.add(:period_start, 'payroll already exists for this period')
  end

  def no_existing_line_items
    return unless payroll_line_items.exists?

    errors.add(:base, 'cannot create payroll run when payroll line items already exist')
  end

  def eligible_payees?
    return false unless company

    company.payees.kept
           .where(payee_type: ELIGIBLE_PAYEE_TYPES)
           .where(JOB_START_DATE_CONDITION, period_end || Date.current)
           .exists?(onboarded: true)
  end

  def eligible_payees_present
    return if eligible_payees?

    errors.add(:base, 'cannot create payroll run without eligible onboarded payees')
  end

  def requires_purpose?
    %w[off_cycle correction].include?(payroll_type)
  end

  def validate_off_cycle_options
    return if off_cycle_options.blank?

    valid_keys = %w[force_supplemental_withholding apply_benefits apply_post_tax_deductions]
    invalid_keys = off_cycle_options.keys - valid_keys

    if invalid_keys.any?
      errors.add(:off_cycle_options, "contains invalid keys: #{invalid_keys.join(', ')}")
    end

    off_cycle_options.each do |key, value|
      unless [true, false].include?(value)
        errors.add(:off_cycle_options, "#{key} must be a boolean")
      end
    end
  end
end
