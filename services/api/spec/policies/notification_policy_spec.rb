require 'rails_helper'

RSpec.describe NotificationPolicy do
  let(:user_profile) { create(:user_profile) }
  let(:notification) { create(:notification, user_profile: user_profile) }
  let(:policy) { described_class.new(user_profile, notification) }

  describe '#index?' do
    it ALLOWS_ACCESS do
      expect(policy.index?).to be true
    end
  end

  describe '#mark_as_read?' do
    context 'when notification belongs to user' do
      it ALLOWS_ACCESS do
        expect(policy.mark_as_read?).to be true
      end
    end

    context 'when notification belongs to other user' do
      let(:other_user) { create(:user_profile) }
      let(:notification) { create(:notification, user_profile: other_user) }

      it 'denies access' do
        expect(policy.mark_as_read?).to be false
      end
    end
  end

  describe '#mark_all_as_read?' do
    it ALLOWS_ACCESS do
      expect(policy.mark_all_as_read?).to be true
    end
  end

  describe '#mark_as_read?' do
    it ALLOWS_ACCESS do
      expect(policy.mark_as_read?).to be true
    end
  end
end
