require 'rails_helper'

RSpec.describe PayrollReimbursementPolicy, type: :policy do
  let(:user) { create(:user_profile) }
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:payroll_employee) do
    employee = build(:payroll_employee, payroll_run: payroll_run)
    employee.save(validate: false)
    employee
  end
  let(:payroll_reimbursement) do
    reimbursement = build(:payroll_reimbursement, reimbursable: payroll_employee)
    reimbursement.save(validate: false)
    reimbursement
  end

  describe '#index?' do
    it 'allows access when user is present and can access payroll run' do
      allow_any_instance_of(PayrollRunPolicy).to receive(:show?).and_return(true)
      policy = described_class.new(user, payroll_reimbursement)
      expect(policy.index?).to be true
    end

    it 'denies access when user is not present' do
      policy = described_class.new(nil, payroll_reimbursement)
      expect(policy.index?).to be false
    end

    it 'denies access when user cannot access payroll run' do
      allow_any_instance_of(PayrollRunPolicy).to receive(:show?).and_return(false)
      policy = described_class.new(user, payroll_reimbursement)
      expect(policy.index?).to be false
    end
  end

  describe '#show?' do
    it 'allows access when user is present and can access payroll run' do
      allow_any_instance_of(PayrollRunPolicy).to receive(:show?).and_return(true)
      policy = described_class.new(user, payroll_reimbursement)
      expect(policy.show?).to be true
    end

    it 'denies access when user is not present' do
      policy = described_class.new(nil, payroll_reimbursement)
      expect(policy.show?).to be false
    end
  end

  describe '#create?' do
    it 'allows creation when user is admin and payroll run is editable' do
      policy = described_class.new(user, payroll_reimbursement)
      allow(policy).to receive_messages(can_modify_payroll?: true, payroll_run_editable?: true)
      expect(policy.create?).to be true
    end

    it 'denies creation when user is not present' do
      policy = described_class.new(nil, payroll_reimbursement)
      expect(policy.create?).to be false
    end
  end

  describe '#update?' do
    it 'allows update when user is admin and payroll run is editable' do
      policy = described_class.new(user, payroll_reimbursement)
      allow(policy).to receive_messages(can_modify_payroll?: true, payroll_run_editable?: true)
      expect(policy.update?).to be true
    end

    it 'denies update when user is not present' do
      policy = described_class.new(nil, payroll_reimbursement)
      expect(policy.update?).to be false
    end
  end

  describe '#destroy?' do
    it 'allows destroy when user is admin and payroll run is editable' do
      policy = described_class.new(user, payroll_reimbursement)
      allow(policy).to receive_messages(can_modify_payroll?: true, payroll_run_editable?: true)
      expect(policy.destroy?).to be true
    end

    it 'denies destroy when user is not present' do
      policy = described_class.new(nil, payroll_reimbursement)
      expect(policy.destroy?).to be false
    end
  end
end
