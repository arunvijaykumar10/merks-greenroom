require 'rails_helper'

RSpec.describe DocumentSettingPolicy, type: :policy do
  let(:document_setting) { double('document_setting') }

  describe 'permissions' do
    context 'when user is super admin' do
      let(:user) { double('user') }
      let(:policy) { described_class.new(user, document_setting) }

      before do
        allow(policy).to receive_messages(admin?: false, super_admin?: true)
      end

      it 'allows index' do
        expect(policy.index?).to be true
      end

      it 'allows show' do
        expect(policy.show?).to be true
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

    context 'when user is admin' do
      let(:user) { double('user') }
      let(:policy) { described_class.new(user, document_setting) }

      before do
        allow(policy).to receive_messages(admin?: true, super_admin?: false)
      end

      it 'allows index' do
        expect(policy.index?).to be true
      end

      it 'allows show' do
        expect(policy.show?).to be true
      end

      it 'allows create' do
        expect(policy.create?).to be true
      end

      it 'allows update' do
        expect(policy.update?).to be true
      end

      it 'allows destroy' do
        expect(policy.destroy?).to be true
      end
    end

    context 'when user is not admin' do
      let(:user) { double('user') }
      let(:policy) { described_class.new(user, document_setting) }

      before do
        allow(policy).to receive_messages(admin?: false, super_admin?: false)
      end

      it 'denies index' do
        expect(policy.index?).to be false
      end

      it 'denies show' do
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

    context 'when user is nil' do
      let(:user) { nil }
      let(:policy) { described_class.new(user, document_setting) }

      it 'denies index' do
        expect(policy.index?).to be false
      end

      it 'denies show' do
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
  end

  describe DocumentSettingPolicy::Scope do
    let(:scope) { double('scope') }
    let(:company) { double('company') }
    let(:user) { double('user') }

    before do
      allow(Current).to receive(:company).and_return(company)
    end

    it 'scopes to current company' do
      expect(scope).to receive(:where).with(company: company)
      described_class.new(user, scope).resolve
    end
  end
end
