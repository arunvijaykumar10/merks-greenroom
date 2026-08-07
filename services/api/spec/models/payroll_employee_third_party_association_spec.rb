require 'rails_helper'

RSpec.describe PayrollEmployeeThirdPartyAssociation, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payroll_employee) }
    it { is_expected.to belong_to(:payroll_third_party) }
  end

  describe 'validations' do
    it {
      expect(subject).to validate_inclusion_of(:association_type).in_array(%w[agent_commission manager_commission
                                                                              child_trust])
    }

    it { is_expected.to validate_presence_of(:percentage) }
    it { is_expected.to validate_numericality_of(:percentage).is_greater_than(0) }
  end
end
