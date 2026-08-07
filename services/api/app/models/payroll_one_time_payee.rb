class PayrollOneTimePayee < ApplicationRecord
  belongs_to :payroll_run
  has_one_attached :receipt
  has_many :addresses, as: :addressable, dependent: :destroy
  has_many :payroll_line_items, as: :payrollable, dependent: :destroy
  has_many :payroll_reimbursements, as: :reimbursable, dependent: :destroy

  accepts_nested_attributes_for :addresses, allow_destroy: true

  validates :company_name, :ein, :created_by, presence: true

  after_create :create_payroll_line_item
  after_create :create_greenroom_fee
  after_update :update_payroll_line_item

  private

  def create_payroll_line_item
    payroll_line_items.create!(category: 'One Time Bills') if payroll_line_items.empty?
  end

  def update_payroll_line_item
    payroll_line_items.first&.touch
  end

  def create_greenroom_fee
    line_item = payroll_line_items.first
    return unless line_item

    line_item.employer_fringes.create!(
      fringe_type: 'greenroom_fee',
      rate: 0.5, # 0.5% of total wages
      calculation_basis: 'gross_wages'
    )
  end
end
