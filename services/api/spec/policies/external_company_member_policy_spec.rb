require 'rails_helper'

RSpec.describe ExternalCompanyMemberPolicy, type: :policy do
  let(:company) { double('company') }
  let(:external_company_member) { double('external_company_member', company: company) }

  shared_examples ALLOWS_ALL_ACTIONS do
    it ALLOWS_SHOW do
      expect(policy.show?).to be true
    end

    it ALLOWS_CREATE do
      expect(policy.create?).to be true
    end

    it ALLOWS_UPDATE do
      expect(policy.update?).to be true
    end

    it ALLOWS_DESTROY do
      expect(policy.destroy?).to be true
    end
  end

  shared_examples 'denies all actions' do
    it DENIES_SHOW do
      expect(policy.show?).to be false
    end

    it DENIES_CREATE do
      expect(policy.create?).to be false
    end

    it DENIES_UPDATE do
      expect(policy.update?).to be false
    end

    it DENIES_DESTROY do
      expect(policy.destroy?).to be false
    end
  end

  describe 'permissions' do
    context 'when user is super admin' do
      let(:user) { double('user', super_admin?: true, companies: double('companies')) }
      let(:policy) { described_class.new(user, external_company_member) }

      it_behaves_like ALLOWS_ALL_ACTIONS
    end

    context 'when user belongs to the company' do
      let(:companies) { double('companies') }
      let(:user) { double('user', super_admin?: false, companies: companies) }
      let(:policy) { described_class.new(user, external_company_member) }

      before do
        allow(companies).to receive(:include?).with(company).and_return(true)
      end

      it_behaves_like ALLOWS_ALL_ACTIONS
    end

    context 'when user does not belong to the company' do
      let(:companies) { double('companies') }
      let(:user) { double('user', super_admin?: false, companies: companies) }
      let(:policy) { described_class.new(user, external_company_member) }

      before do
        allow(companies).to receive(:include?).with(company).and_return(false)
      end

      it_behaves_like 'denies all actions'
    end
  end

  describe ExternalCompanyMemberPolicy::Scope do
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
        allow(user.companies).to receive(:pluck).with(:id).and_return([1, 2])
        expect(scope).to receive(:joins).with(:company).and_return(companies_scope)
        expect(companies_scope).to receive(:where).with(companies: { id: [1, 2] })
        described_class.new(user, scope).resolve
      end
    end
  end
end
