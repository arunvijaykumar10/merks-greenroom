require 'rails_helper'

RSpec.describe UnionPolicy do
  let(:user_profile) { create(:user_profile) }
  let(:union) { create(:union) }
  let(:policy) { described_class.new(user_profile, union) }

  describe '#index?' do
    it 'allows access' do
      expect(policy.index?).to be true
    end
  end

  describe '#show?' do
    it 'allows access' do
      expect(policy.show?).to be true
    end
  end

  describe 'Scope' do
    let(:scope) { described_class::Scope.new(user_profile, Union.all) }

    it 'returns all unions' do
      expect(scope.resolve).to eq(Union.all)
    end
  end
end
