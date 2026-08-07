require 'rails_helper'

RSpec.describe AccessRolePolicy do
  let(:user) { create(:user_profile, email: "policy_test_#{SecureRandom.hex(4)}@example.com") }
  let(:access_role) { create(:access_role) }
  let(:policy) { described_class.new(user, access_role) }

  describe '#index?' do
    it 'allows super_admin' do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.index?).to be true
    end

    it 'denies non-super_admin' do
      allow(user).to receive(:super_admin?).and_return(false)
      expect(policy.index?).to be false
    end

    it 'denies nil user' do
      policy_with_nil_user = described_class.new(nil, access_role)
      expect(policy_with_nil_user).not_to be_index
    end
  end

  describe '#show?' do
    it 'allows super_admin' do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.show?).to be true
    end

    it 'denies non-super_admin' do
      allow(user).to receive(:super_admin?).and_return(false)
      expect(policy.show?).to be false
    end

    it 'denies nil user' do
      policy_with_nil_user = described_class.new(nil, access_role)
      expect(policy_with_nil_user).not_to be_show
    end
  end

  describe AccessRolePolicy::Scope do
    let(:scope) { AccessRole.all }

    describe '#resolve' do
      it 'returns all records for super_admin' do
        allow(user).to receive(:super_admin?).and_return(true)
        policy_scope = described_class.new(user, scope)
        expect(policy_scope.resolve).to eq(scope.all)
      end
    end
  end
end
