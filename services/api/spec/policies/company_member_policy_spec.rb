require 'rails_helper'

RSpec.describe CompanyMemberPolicy, type: :policy do
  let(:company_member) { double('company_member') }

  describe 'permissions' do
    context 'when user is super admin' do
      let(:user) { double('user', active?: true, super_admin?: true, admin?: false) }
      let(:policy) { described_class.new(user, company_member) }

      it 'allows company_admin' do
        expect(policy.company_admin?).to be true
      end

      it 'denies activate (requires admin)' do
        expect(policy.activate?).to be false
      end

      it 'denies deactivate (requires admin)' do
        expect(policy.deactivate?).to be false
      end

      it 'denies update (requires admin)' do
        expect(policy.update?).to be false
      end
    end

    context 'when user is admin' do
      let(:user) { double('user', active?: true, super_admin?: false) }
      let(:policy) { described_class.new(user, company_member) }

      before do
        allow(policy).to receive_messages(admin?: true, super_admin?: false)
      end

      it 'allows company_admin' do
        expect(policy.company_admin?).to be true
      end

      it 'allows activate' do
        expect(policy.activate?).to be true
      end

      it 'allows deactivate' do
        expect(policy.deactivate?).to be true
      end

      it 'allows update' do
        expect(policy.update?).to be true
      end
    end

    context 'when user is not admin' do
      let(:user) { double('user', active?: true, super_admin?: false, admin?: false) }
      let(:policy) { described_class.new(user, company_member) }

      it DENIES_COMPANY_ADMIN do
        expect(policy.company_admin?).to be false
      end

      it DENIES_ACTIVATE do
        expect(policy.activate?).to be false
      end

      it DENIES_DEACTIVATE do
        expect(policy.deactivate?).to be false
      end

      it DENIES_UPDATE do
        expect(policy.update?).to be false
      end
    end

    context 'when user is inactive' do
      let(:user) { double('user', active?: false, super_admin?: true, admin?: true) }
      let(:policy) { described_class.new(user, company_member) }

      it DENIES_COMPANY_ADMIN do
        expect(policy.company_admin?).to be false
      end

      it DENIES_ACTIVATE do
        expect(policy.activate?).to be false
      end

      it DENIES_DEACTIVATE do
        expect(policy.deactivate?).to be false
      end

      it DENIES_UPDATE do
        expect(policy.update?).to be false
      end
    end

    context 'when user is nil' do
      let(:user) { nil }
      let(:policy) { described_class.new(user, company_member) }

      it DENIES_COMPANY_ADMIN do
        expect(policy.company_admin?).to be false
      end

      it DENIES_ACTIVATE do
        expect(policy.activate?).to be false
      end

      it DENIES_DEACTIVATE do
        expect(policy.deactivate?).to be false
      end

      it DENIES_UPDATE do
        expect(policy.update?).to be false
      end
    end
  end

  describe CompanyMemberPolicy::Scope do
    let(:scope) { double('scope') }

    context 'when user is super admin' do
      let(:user) { double('user', super_admin?: true) }

      it 'returns all records' do
        expect(scope).to receive(:all)
        described_class.new(user, scope).resolve
      end
    end

    context 'when user is not super admin' do
      let(:user) { double('user', super_admin?: false, companies: double('companies')) }
      let(:companies_scope) { double('companies_scope') }

      it 'returns scoped records by user companies' do
        allow(user.companies).to receive(:ids).and_return([1, 2])
        expect(scope).to receive(:joins).with(:company).and_return(companies_scope)
        expect(companies_scope).to receive(:where).with(companies: { id: [1, 2] })
        described_class.new(user, scope).resolve
      end
    end
  end
end
