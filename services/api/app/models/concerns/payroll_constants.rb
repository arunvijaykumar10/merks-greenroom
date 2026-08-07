# frozen_string_literal: true

module PayrollConstants
  # Payroll Run Statuses
  PAYROLL_STATUSES = {
    draft: 'draft',
    pending: 'pending',
    processing: 'processing',
    paid: 'paid',
    partially_paid: 'partially_paid',
    failed: 'failed',
    cancelled: 'cancelled'
  }.freeze

  VALID_PAYROLL_STATUSES = PAYROLL_STATUSES.values.freeze

  # Payroll Run Types
  PAYROLL_TYPES = {
    regular: 'regular',
    investor_distribution: 'investor_distribution',
    off_cycle: 'off_cycle',
    prepay: 'prepay',
    amendment: 'amendment'
  }.freeze

  VALID_PAYROLL_TYPES = PAYROLL_TYPES.values.freeze

  # Pay Frequencies
  PAY_FREQUENCIES = {
    weekly: 'weekly',
    biweekly: 'biweekly',
    bi_weekly: 'bi_weekly',
    monthly: 'monthly'
  }.freeze

  VALID_PAY_FREQUENCIES = PAY_FREQUENCIES.values.freeze

  # Payee Types
  PAYEE_TYPES = {
    employee: 'employee',
    contractor: 'contractor',
    vendor: 'vendor',
    loanout: 'loanout'
  }.freeze

  VALID_PAYEE_TYPES = PAYEE_TYPES.values.freeze

  # Third Party Types
  # Note: vendor and contractor can act as third parties in certain payment scenarios
  THIRD_PARTY_TYPES = {
    vendor: 'vendor',
    contractor: 'contractor',
    agent: 'agent',
    manager: 'manager',
    child_trust: 'child_trust'
  }.freeze

  VALID_THIRD_PARTY_TYPES = THIRD_PARTY_TYPES.values.freeze

  # Status Transitions
  VALID_STATUS_TRANSITIONS = {
    'draft' => %w[pending cancelled].freeze,
    'pending' => %w[processing cancelled].freeze,
    'processing' => %w[paid partially_paid failed].freeze,
    'partially_paid' => ['paid'].freeze,
    'paid' => [].freeze,
    'failed' => ['draft'].freeze,
    'cancelled' => [].freeze
  }.freeze

  module_function

  def valid_status_transition?(from_status, to_status)
    VALID_STATUS_TRANSITIONS.fetch(from_status, []).include?(to_status)
  end
end
