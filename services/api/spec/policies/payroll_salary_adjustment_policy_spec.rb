require 'rails_helper'

RSpec.describe PayrollSalaryAdjustmentPolicy, type: :policy do
  let(:user) { create(:user_profile) }
  let(:payroll_salary_adjustment) do
    payroll_run = build(:payroll_run)
    payroll_run.save(validate: false)
    payroll_employee = build(:payroll_employee, payroll_run: payroll_run)
    payroll_employee.save(validate: false)
    payroll_line_item = build(:payroll_line_item, payrollable: payroll_employee)
    payroll_line_item.save(validate: false)
    adjustment = build(:payroll_salary_adjustment, payroll_line_item: payroll_line_item)
    adjustment.save(validate: false)
    adjustment
  end

  describe '#create?' do
    it 'allows creation when user is admin' do
      policy = described_class.new(user, payroll_salary_adjustment)
      allow(policy).to receive_messages(can_modify_payroll?: true, payroll_run_editable?: true)
      expect(policy.create?).to be true
    end

    it 'denies creation when user is not admin' do
      allow(user).to receive(:admin?).and_return(false)
      policy = described_class.new(user, payroll_salary_adjustment)
      expect(policy.create?).to be false
    end
  end

  describe '#update?' do
    it 'allows update when user is admin' do
      policy = described_class.new(user, payroll_salary_adjustment)
      allow(policy).to receive_messages(can_modify_payroll?: true, payroll_run_editable?: true)
      expect(policy.update?).to be true
    end

    it 'denies update when user is not admin' do
      allow(user).to receive(:admin?).and_return(false)
      policy = described_class.new(user, payroll_salary_adjustment)
      expect(policy.update?).to be false
    end
  end

  describe '#destroy?' do
    it 'allows destroy when user is admin' do
      policy = described_class.new(user, payroll_salary_adjustment)
      allow(policy).to receive_messages(can_modify_payroll?: true, payroll_run_editable?: true)
      expect(policy.destroy?).to be true
    end

    it 'denies destroy when user is not admin' do
      allow(user).to receive(:admin?).and_return(false)
      policy = described_class.new(user, payroll_salary_adjustment)
      expect(policy.destroy?).to be false
    end
  end
end
