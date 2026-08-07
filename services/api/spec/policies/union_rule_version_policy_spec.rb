require 'rails_helper'

RSpec.describe UnionRuleVersionPolicy, type: :policy do
  let(:union_rule_version) { double('union_rule_version') }

  describe 'permissions' do
    context 'when user is super admin' do
      let(:user) { double('user', super_admin?: true) }
      let(:policy) { described_class.new(user, union_rule_version) }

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

    context 'when user is not super admin' do
      let(:user) { double('user', super_admin?: false) }
      let(:policy) { described_class.new(user, union_rule_version) }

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

    context 'when user is nil' do
      let(:user) { nil }
      let(:policy) { described_class.new(user, union_rule_version) }

      it 'raises error on show' do
        expect { policy.show? }.to raise_error(NoMethodError)
      end

      it 'raises error on create' do
        expect { policy.create? }.to raise_error(NoMethodError)
      end

      it 'raises error on update' do
        expect { policy.update? }.to raise_error(NoMethodError)
      end

      it 'raises error on destroy' do
        expect { policy.destroy? }.to raise_error(NoMethodError)
      end
    end
  end

  describe UnionRuleVersionPolicy::Scope do
    let(:scope) { double('scope') }

    context 'when user is super admin' do
      let(:user) { double('user', super_admin?: true) }

      it 'returns all records' do
        expect(scope).to receive(:all)
        described_class.new(user, scope).resolve
      end
    end

    context 'when user is not super admin' do
      let(:user) { double('user', super_admin?: false) }

      it 'returns no records' do
        expect(scope).to receive(:none)
        described_class.new(user, scope).resolve
      end
    end
  end
end
