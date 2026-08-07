class PayrollEmployeeThirdPartyAssociation < ApplicationRecord
  belongs_to :payroll_employee
  belongs_to :payroll_third_party

  validates :association_type, inclusion: {
    in: %w[agent_commission manager_commission child_trust]
  }
  validates :percentage, presence: true, numericality: { greater_than: 0 }
end
