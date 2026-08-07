require 'rails_helper'

RSpec.describe PayrollReimbursement, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:reimbursable) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:reimbursement_type) }
    it { is_expected.to validate_presence_of(:amount) }
    it { is_expected.to validate_numericality_of(:amount).is_greater_than(0) }
  end

  describe 'scopes' do
    let(:payroll_run) do
      run = build(:payroll_run)
      run.save(validate: false)
      run
    end
    let(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run)
      employee.save(validate: false)
      employee
    end
    let(:payroll_line_item) do
      item = build(:payroll_line_item, payrollable: payroll_employee)
      item.save(validate: false)
      item
    end
    let(:payroll_third_party) do
      third_party = build(:payroll_third_party, payroll_run: payroll_run)
      third_party.save(validate: false)
      third_party
    end
    let!(:travel_reimbursement) do
      reimbursement = build(:payroll_reimbursement, reimbursable: payroll_line_item,
                                                    reimbursement_type: 'travel_expense')
      reimbursement.save(validate: false)
      reimbursement
    end
    let!(:meal_reimbursement) do
      reimbursement = build(:payroll_reimbursement, reimbursable: payroll_line_item, reimbursement_type: 'meal_expense')
      reimbursement.save(validate: false)
      reimbursement
    end
    let!(:third_party_reimbursement) do
      reimbursement = build(:payroll_reimbursement, reimbursable: payroll_third_party,
                                                    reimbursement_type: 'travel_expense')
      reimbursement.save(validate: false)
      reimbursement
    end

    describe '.by_type' do
      it 'returns reimbursements by type' do
        expect(described_class.by_type('travel_expense')).to include(travel_reimbursement,
                                                                     third_party_reimbursement)
        expect(described_class.by_type('travel_expense')).not_to include(meal_reimbursement)
      end
    end

    it 'works with both PayrollLineItem and PayrollThirdParty' do
      expect(travel_reimbursement.reimbursable).to eq(payroll_line_item)
      expect(third_party_reimbursement.reimbursable).to eq(payroll_third_party)
    end
  end
end
