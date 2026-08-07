require 'rails_helper'

RSpec.describe PayrollOneTimePayeePolicy do
  let(:admin_user) { double('User', admin?: true, super_admin?: false) }
  let(:regular_user) { double('User', admin?: false, super_admin?: false) }
  let(:super_admin_user) { double('User', admin?: false, super_admin?: true) }
  let(:payroll_one_time_payee) { build(:payroll_one_time_payee) }

  describe '#index?' do
    it 'allows super admin users' do
      policy = described_class.new(super_admin_user, payroll_one_time_payee)
      expect(policy.index?).to be true
    end

    it ALLOWS_ADMIN_USERS do
      policy = described_class.new(admin_user, payroll_one_time_payee)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.index?).to be true
    end

    it DENIES_REGULAR_USERS do
      policy = described_class.new(regular_user, payroll_one_time_payee)
      expect(policy.index?).to be false
    end
  end

  describe '#show?' do
    it 'allows super admin users' do
      policy = described_class.new(super_admin_user, payroll_one_time_payee)
      expect(policy.show?).to be true
    end

    it ALLOWS_ADMIN_USERS do
      policy = described_class.new(admin_user, payroll_one_time_payee)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.show?).to be true
    end

    it DENIES_REGULAR_USERS do
      policy = described_class.new(regular_user, payroll_one_time_payee)
      expect(policy.show?).to be false
    end
  end

  describe '#create?' do
    it ALLOWS_ADMIN_USERS do
      policy = described_class.new(admin_user, payroll_one_time_payee)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.create?).to be true
    end

    it DENIES_REGULAR_USERS do
      policy = described_class.new(regular_user, payroll_one_time_payee)
      expect(policy.create?).to be false
    end
  end

  describe '#update?' do
    it ALLOWS_ADMIN_USERS do
      policy = described_class.new(admin_user, payroll_one_time_payee)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.update?).to be true
    end

    it DENIES_REGULAR_USERS do
      policy = described_class.new(regular_user, payroll_one_time_payee)
      expect(policy.update?).to be false
    end
  end

  describe '#destroy?' do
    it ALLOWS_ADMIN_USERS do
      policy = described_class.new(admin_user, payroll_one_time_payee)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.destroy?).to be true
    end

    it DENIES_REGULAR_USERS do
      policy = described_class.new(regular_user, payroll_one_time_payee)
      expect(policy.destroy?).to be false
    end
  end

  describe '#bulk?' do
    it ALLOWS_ADMIN_USERS do
      policy = described_class.new(admin_user, payroll_one_time_payee)
      allow(policy).to receive(:admin?).and_return(true)
      expect(policy.bulk?).to be true
    end

    it DENIES_REGULAR_USERS do
      policy = described_class.new(regular_user, payroll_one_time_payee)
      expect(policy.bulk?).to be false
    end
  end

  describe 'Scope' do
    let(:company1) { create(:company) }
    let(:company2) { create(:company) }
    let(:payroll_run1) do
      run = build(:payroll_run, company: company1)
      run.save(validate: false)
      run
    end
    let(:payroll_run2) do
      run = build(:payroll_run, company: company2)
      run.save(validate: false)
      run
    end
    let!(:payroll_one_time_payee1) do
      payee = build(:payroll_one_time_payee, payroll_run: payroll_run1)
      payee.save(validate: false)
      payee
    end
    let!(:payroll_one_time_payee2) do
      payee = build(:payroll_one_time_payee, payroll_run: payroll_run2)
      payee.save(validate: false)
      payee
    end

    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it 'returns all payroll one time payees' do
        resolved_scope = Pundit.policy_scope(user, PayrollOneTimePayee)
        expect(resolved_scope).to include(payroll_one_time_payee1, payroll_one_time_payee2)
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company1, access_role: admin_role) }

      it 'returns only payroll one time payees from user companies' do
        resolved_scope = Pundit.policy_scope(user, PayrollOneTimePayee)
        expect(resolved_scope).to include(payroll_one_time_payee1)
        expect(resolved_scope).not_to include(payroll_one_time_payee2)
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it 'returns no payroll one time payees' do
        resolved_scope = Pundit.policy_scope(user, PayrollOneTimePayee)
        expect(resolved_scope).to be_empty
      end
    end
  end
end
