require 'rails_helper'

RSpec.describe PayrollDeductionPolicy, type: :policy do
  let(:user) { create(:user_profile) }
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
  let(:payroll_deduction) do
    deduction = build(:payroll_deduction, payroll_employee: payroll_employee, payroll_line_item: payroll_line_item)
    deduction.save(validate: false)
    deduction
  end

  describe '#create?' do
    it 'allows creation when user is admin' do
      policy = described_class.new(user, payroll_deduction)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.create?).to be true
    end

    it 'denies creation when user is not admin' do
      policy = described_class.new(user, payroll_deduction)
      allow(policy).to receive(:admin?).and_return(false)
      expect(policy.create?).to be false
    end
  end

  describe '#update?' do
    it 'allows update when user is admin' do
      policy = described_class.new(user, payroll_deduction)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.update?).to be true
    end

    it 'denies update when user is not admin' do
      policy = described_class.new(user, payroll_deduction)
      allow(policy).to receive(:admin?).and_return(false)
      expect(policy.update?).to be false
    end
  end

  describe '#destroy?' do
    it 'allows destroy when user is admin' do
      policy = described_class.new(user, payroll_deduction)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.destroy?).to be true
    end

    it 'denies destroy when user is not admin' do
      policy = described_class.new(user, payroll_deduction)
      allow(policy).to receive(:admin?).and_return(false)
      expect(policy.destroy?).to be false
    end
  end
end
