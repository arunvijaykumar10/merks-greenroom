require 'rails_helper'

RSpec.describe ApplicationPolicy do
  let(:user) { create(:user_profile) }
  let(:record) { double }
  let(:policy) { described_class.new(user, record) }

  describe '#initialize' do
    it 'sets user and record' do
      expect(policy.user).to eq(user)
      expect(policy.record).to eq(record)
    end
  end

  describe 'default permissions' do
    it 'denies index' do
      expect(policy.index?).to be false
    end

    it 'denies show' do
      expect(policy.show?).to be false
    end

    it 'denies create' do
      expect(policy.create?).to be false
    end

    it 'denies update' do
      expect(policy.update?).to be false
    end

    it 'denies destroy' do
      expect(policy.destroy?).to be false
    end
  end

  describe 'aliased methods' do
    it 'new? delegates to create?' do
      expect(policy.new?).to eq(policy.create?)
    end

    it 'edit? delegates to update?' do
      expect(policy.edit?).to eq(policy.update?)
    end
  end

  describe ApplicationPolicy::Scope do
    let(:scope) { double }
    let(:policy_scope) { described_class.new(user, scope) }

    describe '#initialize' do
      it 'sets user and scope' do
        expect(policy_scope.send(:user)).to eq(user)
        expect(policy_scope.send(:scope)).to eq(scope)
      end
    end

    describe '#resolve' do
      it 'raises NotImplementedError with specific message' do
        expect do
          policy_scope.resolve
        end.to raise_error(NotImplementedError, "You must define #resolve in #{policy_scope.class}")
      end
    end
  end
end
