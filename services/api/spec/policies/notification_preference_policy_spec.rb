require 'rails_helper'

RSpec.describe NotificationPreferencePolicy, type: :policy do
  let(:user_profile) { double('user_profile') }
  let(:notification_preference) { double('notification_preference', user_profile: user_profile) }

  describe 'permissions' do
    context 'when user owns the notification preference' do
      let(:user) { user_profile }
      let(:policy) { described_class.new(user, notification_preference) }

      it 'allows show' do
        expect(policy.show?).to be true
      end

      it 'allows update' do
        expect(policy.update?).to be true
      end
    end

    context 'when user does not own the notification preference' do
      let(:other_user) { double('other_user') }
      let(:user) { other_user }
      let(:policy) { described_class.new(user, notification_preference) }

      it 'denies show' do
        expect(policy.show?).to be false
      end

      it 'denies update' do
        expect(policy.update?).to be false
      end
    end

    context 'when user is nil' do
      let(:user) { nil }
      let(:policy) { described_class.new(user, notification_preference) }

      it 'denies show' do
        expect(policy.show?).to be false
      end

      it 'denies update' do
        expect(policy.update?).to be false
      end
    end
  end

  describe '#permitted_attributes' do
    let(:user) { double('user') }
    let(:policy) { described_class.new(user, notification_preference) }

    it 'returns permitted attributes' do
      expect(policy.permitted_attributes).to eq([:settings])
    end
  end
end
