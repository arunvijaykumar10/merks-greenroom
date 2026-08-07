require 'rails_helper'

RSpec.describe PayeePolicy do
  subject { described_class }

  let(:company) { create(:company) }
  let(:other_company) { create(:company) }
  let(:user) { create(:user_profile) }
  let(:super_admin_user) { create(:user_profile, super_admin: true) }
  let(:admin_member) { create(:company_member, :admin, company: company, profile: user) }
  let(:employee_member) { create(:company_member, company: company, profile: user) }

  let(:company_member_payable) { create(:company_member, company: company) }
  let(:external_company_member_payable) { double('ExternalCompanyMember', company: company) }
  let(:other_payable) { double('OtherPayable') }

  let(:payee_with_company_member) do
    double('Payee', payable_type: 'CompanyMember', payable: company_member_payable)
  end

  let(:payee_with_external_member) do
    double('Payee', payable_type: 'ExternalCompanyMember', payable: external_company_member_payable)
  end

  let(:payee_with_other_type) do
    double('Payee', payable_type: 'OtherType', payable: other_payable)
  end

  describe '#index?' do
    it 'allows all users' do
      expect(subject.new(user, nil).index?).to be true
      expect(subject.new(nil, nil).index?).to be true
    end
  end

  describe '#show?' do
    context 'when user is super admin' do
      it ALLOWS_ACCESS do
        expect(subject.new(super_admin_user, payee_with_company_member).show?).to be true
      end
    end

    context 'when user is company member' do
      before { employee_member }

      it ALLOWS_ACCESS do
        expect(subject.new(user, payee_with_company_member).show?).to be true
      end

      it ALLOWS_ACCESS do
        expect(subject.new(user, payee_with_external_member).show?).to be true
      end
    end

    context 'when user is not company member' do
      it DENIES_ACCESS do
        expect(subject.new(user, payee_with_company_member).show?).to be false
      end
    end

    context WHEN_USER_IS_NIL do
      it DENIES_ACCESS do
        expect(subject.new(nil, payee_with_company_member).show?).to be false
      end
    end
  end

  describe '#update?' do
    context WHEN_USER_IS_ADMIN do
      before { admin_member }

      it ALLOWS_ACCESS do
        expect(subject.new(user, payee_with_company_member).update?).to be true
      end
    end

    context 'when user is not admin' do
      before { employee_member }

      it DENIES_ACCESS do
        expect(subject.new(user, payee_with_company_member).update?).to be false
      end
    end
  end

  describe '#create?' do
    context WHEN_USER_IS_ADMIN do
      before { admin_member }

      it ALLOWS_ACCESS do
        expect(subject.new(user, payee_with_company_member).create?).to be true
      end
    end

    context 'when user is not admin' do
      before { employee_member }

      it DENIES_ACCESS do
        expect(subject.new(user, payee_with_company_member).create?).to be false
      end
    end
  end

  describe 'private methods' do
    let(:policy) { subject.new(user, payee_with_company_member) }

    describe '#super_admin?' do
      context 'when user is super admin' do
        let(:user) { super_admin_user }

        it RETURNS_TRUE do
          expect(policy.send(:super_admin?)).to be true
        end
      end

      context 'when user is not super admin' do
        it RETURNS_FALSE do
          expect(policy.send(:super_admin?)).to be false
        end
      end

      context WHEN_USER_IS_NIL do
        let(:user) { nil }

        it RETURNS_FALSE do
          expect(policy.send(:super_admin?)).to be false
        end
      end
    end

    describe '#admin?' do
      context 'when user has admin role' do
        before { admin_member }

        it RETURNS_TRUE do
          expect(policy.send(:admin?)).to be true
        end
      end

      context 'when user does not have admin role' do
        before { employee_member }

        it RETURNS_FALSE do
          expect(policy.send(:admin?)).to be false
        end
      end
    end

    describe '#employee?' do
      context 'when user has employee role' do
        before { employee_member }

        it RETURNS_TRUE do
          expect(policy.send(:employee?)).to be true
        end
      end

      context WHEN_USER_IS_ADMIN do
        before { admin_member }

        it RETURNS_FALSE do
          expect(policy.send(:employee?)).to be false
        end
      end
    end

    describe '#company_member?' do
      context WHEN_USER_AND_RECORD_EXIST do
        before { employee_member }

        context 'with CompanyMember payable' do
          it RETURNS_TRUE do
            expect(policy.send(:company_member?)).to be true
          end
        end

        context 'with ExternalCompanyMember payable' do
          let(:policy) { subject.new(user, payee_with_external_member) }

          it RETURNS_TRUE do
            expect(policy.send(:company_member?)).to be true
          end
        end

        context 'with other payable type' do
          let(:policy) { subject.new(user, payee_with_other_type) }

          it RETURNS_FALSE do
            expect(policy.send(:company_member?)).to be false
          end
        end
      end

      context WHEN_USER_IS_NIL do
        let(:policy) { subject.new(nil, payee_with_company_member) }

        it RETURNS_FALSE do
          expect(policy.send(:company_member?)).to be false
        end
      end

      context 'when record is nil' do
        let(:policy) { subject.new(user, nil) }

        it RETURNS_FALSE do
          expect(policy.send(:company_member?)).to be false
        end
      end
    end

    describe '#company_member_with_role?' do
      context WHEN_USER_AND_RECORD_EXIST do
        before { admin_member }

        context 'with CompanyMember payable' do
          it RETURNS_TRUE do
            expect(policy.send(:company_member_with_role?, 'admin')).to be true
          end

          it RETURNS_FALSE do
            expect(policy.send(:company_member_with_role?, 'employee')).to be false
          end
        end

        context 'with ExternalCompanyMember payable' do
          let(:policy) { subject.new(user, payee_with_external_member) }

          it RETURNS_TRUE do
            expect(policy.send(:company_member_with_role?, 'admin')).to be true
          end
        end

        context 'with other payable type' do
          let(:policy) { subject.new(user, payee_with_other_type) }

          it RETURNS_FALSE do
            expect(policy.send(:company_member_with_role?, 'admin')).to be false
          end
        end
      end

      context WHEN_USER_IS_NIL do
        let(:policy) { subject.new(nil, payee_with_company_member) }

        it RETURNS_FALSE do
          expect(policy.send(:company_member_with_role?, 'admin')).to be false
        end
      end

      context 'when record is nil' do
        let(:policy) { subject.new(user, nil) }

        it RETURNS_FALSE do
          expect(policy.send(:company_member_with_role?, 'admin')).to be false
        end
      end
    end
  end

  describe PayeePolicy::Scope do
    let(:scope) { double('scope') }
    let(:policy_scope) { described_class.new(user, scope) }

    describe '#resolve' do
      it 'returns all records' do
        expect(scope).to receive(:all)
        policy_scope.resolve
      end
    end
  end
end
