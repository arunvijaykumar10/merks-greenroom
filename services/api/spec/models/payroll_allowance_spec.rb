require 'rails_helper'

RSpec.describe PayrollAllowance, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payroll_employee) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:allowance_type) }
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
    let!(:meal_allowance) do
      payroll_line_item = build(:payroll_line_item, payrollable: payroll_employee)
      payroll_line_item.save(validate: false)
      allowance = build(:payroll_allowance, payroll_employee: payroll_employee, payroll_line_item: payroll_line_item,
                                            allowance_type: 'meal_allowance')
      allowance.save(validate: false)
      allowance
    end
    let!(:travel_allowance) do
      payroll_line_item = build(:payroll_line_item, payrollable: payroll_employee)
      payroll_line_item.save(validate: false)
      allowance = build(:payroll_allowance, payroll_employee: payroll_employee, payroll_line_item: payroll_line_item,
                                            allowance_type: 'travel_allowance')
      allowance.save(validate: false)
      allowance
    end

    describe '.by_type' do
      it 'returns allowances by type' do
        expect(described_class.by_type('meal_allowance')).to include(meal_allowance)
        expect(described_class.by_type('meal_allowance')).not_to include(travel_allowance)
      end
    end
  end
end
