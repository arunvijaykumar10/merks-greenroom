class PayrollThirdParty < ApplicationRecord
  include PayrollConstants

  # Model-specific constants
  PURPOSES = %w[services bill_payment commission trust_distribution].freeze

  belongs_to :payroll_run
  belongs_to :payee
  belongs_to :payroll_line_item, optional: true
  has_many :payroll_line_items, as: :payrollable, dependent: :destroy
  has_many :payroll_reimbursements, as: :reimbursable, dependent: :destroy
  belongs_to :source_payee, class_name: 'Payee', optional: true
  has_many :payroll_employee_third_party_associations, dependent: :destroy
  has_many :associated_employees, through: :payroll_employee_third_party_associations, source: :payroll_employee

  validates :third_party_type, inclusion: { in: VALID_THIRD_PARTY_TYPES }
  validates :purpose, inclusion: { in: PURPOSES }, allow_blank: true

  validates :percentage, numericality: { greater_than: 0, less_than_or_equal_to: 100 }, allow_blank: true
  validates :payee_id, uniqueness: { scope: %i[payroll_run_id third_party_type] }

  after_create :create_payroll_line_item
  after_create :create_greenroom_fee
  after_update :update_payroll_line_item
  after_update :recalculate_employer_fringes, if: :saved_change_to_amount?

  scope :vendors, -> { where(third_party_type: 'vendor') }
  scope :contractors, -> { where(third_party_type: 'contractor') }
  scope :agents, -> { where(third_party_type: 'agent') }
  scope :managers, -> { where(third_party_type: 'manager') }

  def self.ransackable_attributes(auth_object = nil)
    return [] unless auth_object&.admin?

    %w[third_party_type amount created_at]
  end

  def self.ransackable_associations(auth_object = nil)
    return [] unless auth_object&.admin?

    %w[payee]
  end

  def calculated_amount
    return amount if amount.present?
    return 0 unless percentage.present? && source_payee

    source_line_item = payroll_run.payroll_line_items.find_by(payee: source_payee)
    return 0 unless source_line_item

    (source_line_item.net_pay * percentage / 100).round(2)
  end

  private

  def create_payroll_line_item
    return unless payroll_line_items.empty?

    line_item = payroll_line_items.create!(category: third_party_type.titleize)
    update_column(:payroll_line_item_id, line_item.id)
  end

  def update_payroll_line_item
    line_item = payroll_line_items.first
    line_item&.touch
  end

  def create_greenroom_fee
    # Skip GreenRoom fee for child trust - it's an internal distribution, not a service
    return if third_party_type == 'child_trust'

    line_item = payroll_line_items.first
    return unless line_item

    fringe = line_item.employer_fringes.create!(
      fringe_type: 'greenroom_fee',
      rate: 0.5, # 0.5% of total wages
      calculation_basis: 'gross_wages'
    )

    # Ensure calculated_amount is set by triggering calculation
    fringe.save! if fringe.calculated_amount.nil?
  end

  def recalculate_employer_fringes
    payroll_line_items.each do |line_item|
      line_item.employer_fringes.each(&:save!)
    end
  end
end
