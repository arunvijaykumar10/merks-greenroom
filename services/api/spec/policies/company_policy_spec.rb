require 'rails_helper'

RSpec.describe CompanyPolicy do
  let(:user) { create(:user_profile, active: true) }
  let(:company) { create(:company) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:employee_role) { create(:access_role, :employee) }
  let(:policy) { described_class.new(user, company) }

  describe '#index?' do
    it 'allows all users' do
      expect(policy.index?).to be true
    end
  end

  describe '#show?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.show?).to be true
    end

    it 'allows company_member' do
      create(:company_member, profile: user, company: company)
      expect(policy.show?).to be true
    end

    it 'denies non-member' do
      expect(policy.show?).to be false
    end
  end

  describe '#update?' do
    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.update?).to be true
    end

    it DENIES_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.update?).to be false
    end
  end

  describe '#create?' do
    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.create?).to be true
    end

    it ALLOWS_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.create?).to be true
    end
  end

  describe '#suspend?' do
    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.suspend?).to be true
    end

    it DENIES_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.suspend?).to be false
    end
  end

  describe '#activate?' do
    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.activate?).to be true
    end

    it DENIES_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.activate?).to be false
    end
  end

  describe '#submit_for_review?' do
    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.submit_for_review?).to be true
    end

    it DENIES_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.submit_for_review?).to be false
    end
  end

  describe '#approve?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.approve?).to be true
    end

    it DENIES_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.approve?).to be false
    end
  end

  describe '#reject?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.reject?).to be true
    end

    it DENIES_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.reject?).to be false
    end
  end

  describe '#show_configs?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.show_configs?).to be true
    end

    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.show_configs?).to be true
    end

    it DENIES_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.show_configs?).to be false
    end
  end

  describe '#review_status?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.review_status?).to be true
    end

    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.review_status?).to be true
    end

    it DENIES_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.review_status?).to be false
    end
  end

  describe '#create_payee?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.create_payee?).to be true
    end

    it ALLOWS_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.create_payee?).to be true
    end

    it DENIES_EMPLOYEE do
      create(:company_member, profile: user, company: company, access_role: employee_role)
      expect(policy.create_payee?).to be false
    end
  end

  describe '#index_approved?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.index_approved?).to be true
    end

    it DENIES_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.index_approved?).to be false
    end
  end

  describe '#index_rejected?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.index_rejected?).to be true
    end

    it DENIES_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.index_rejected?).to be false
    end
  end

  describe '#index_pending?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.index_pending?).to be true
    end

    it DENIES_ADMIN do
      create(:company_member, profile: user, company: company, access_role: admin_role)
      expect(policy.index_pending?).to be false
    end
  end

  describe 'private methods' do
    describe '#super_admin?' do
      it 'returns true for super admin user' do
        allow(user).to receive(:super_admin?).and_return(true)
        expect(policy.send(:super_admin?)).to be true
      end

      it 'returns false for nil user' do
        policy_with_nil_user = described_class.new(nil, company)
        expect(policy_with_nil_user.send(:super_admin?)).to be false
      end
    end

    describe '#company_member?' do
      it 'returns true when user is company member' do
        create(:company_member, profile: user, company: company)
        expect(policy.send(:company_member?)).to be true
      end

      it 'returns false when user is not company member' do
        expect(policy.send(:company_member?)).to be false
      end
    end

    describe '#employee?' do
      it 'returns true for employee role' do
        create(:company_member, profile: user, company: company, access_role: employee_role)
        expect(policy.send(:employee?)).to be true
      end

      it 'returns false for admin role' do
        create(:company_member, profile: user, company: company, access_role: admin_role)
        expect(policy.send(:employee?)).to be false
      end
    end

    describe '#company_member_with_role?' do
      it 'returns true for matching role' do
        create(:company_member, profile: user, company: company, access_role: admin_role)
        expect(policy.send(:company_member_with_role?, 'admin')).to be true
      end

      it 'returns false for non-matching role' do
        create(:company_member, profile: user, company: company, access_role: employee_role)
        expect(policy.send(:company_member_with_role?, 'admin')).to be false
      end

      it 'handles nil user' do
        policy_with_nil_user = described_class.new(nil, company)
        expect(policy_with_nil_user.send(:company_member_with_role?, 'admin')).to be false
      end

      it 'handles nil record' do
        policy_with_nil_record = described_class.new(user, nil)
        expect(policy_with_nil_record.send(:company_member_with_role?, 'admin')).to be false
      end
    end
  end

  describe CompanyPolicy::Scope do
    let(:scope) { Company.all }
    let(:policy_scope) { described_class.new(user, scope) }

    describe '#resolve' do
      it 'returns all companies for super_admin' do
        allow(user).to receive(:super_admin?).and_return(true)
        expect(policy_scope.resolve).to eq(scope.all)
      end

      it 'returns user companies for regular user' do
        create(:company_member, profile: user, company: company)
        expect(policy_scope.resolve).to be_a(ActiveRecord::Relation)
      end

      it 'handles nil user' do
        policy_scope_nil = described_class.new(nil, scope)
        expect(policy_scope_nil.resolve).to be_a(ActiveRecord::Relation)
      end
    end
  end
end
