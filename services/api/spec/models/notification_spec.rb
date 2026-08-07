require 'rails_helper'

RSpec.describe Notification, type: :model do
  let(:user_profile) { create(:user_profile) }
  let(:company) { create(:company) }

  describe 'associations' do
    it { is_expected.to belong_to(:user_profile) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:user_profile) }
    it { is_expected.to validate_presence_of(:message) }
  end

  describe 'scopes' do
    let!(:read_notification) { create(:notification, user_profile: user_profile, read_at: Time.current) }
    let!(:unread_notification) { create(:notification, user_profile: user_profile, read_at: nil) }

    describe '.unread' do
      it 'returns unread notifications' do
        expect(described_class.unread).to include(unread_notification)
        expect(described_class.unread).not_to include(read_notification)
      end
    end

    describe '.read' do
      it 'returns read notifications' do
        expect(described_class.read).to include(read_notification)
        expect(described_class.read).not_to include(unread_notification)
      end
    end
  end

  describe '#read?' do
    it 'returns true when read_at is present' do
      notification = create(:notification, user_profile: user_profile, read_at: Time.current)
      expect(notification.read?).to be true
    end

    it 'returns false when read_at is nil' do
      notification = create(:notification, user_profile: user_profile, read_at: nil)
      expect(notification.read?).to be false
    end
  end

  describe '#unread?' do
    it 'returns false when read_at is present' do
      notification = create(:notification, user_profile: user_profile, read_at: Time.current)
      expect(notification.unread?).to be false
    end

    it 'returns true when read_at is nil' do
      notification = create(:notification, user_profile: user_profile, read_at: nil)
      expect(notification.unread?).to be true
    end
  end

  describe '#mark_as_read!' do
    it 'sets read_at timestamp' do
      notification = create(:notification, user_profile: user_profile, read_at: nil)
      expect { notification.mark_as_read! }.to change { notification.read_at }.from(nil)
    end

    it 'does not update read_at if already read' do
      original_time = 1.hour.ago
      notification = create(:notification, user_profile: user_profile, read_at: original_time)
      expect { notification.mark_as_read! }.not_to(change { notification.read_at })
    end
  end

  describe 'notification classification' do
    it 'can be classified by notification_type' do
      skip 'notification_type column not available' unless described_class.column_names.include?('notification_type')

      admin_notification = create(:notification, user_profile: user_profile, notification_type: 'admin')
      employee_notification = create(:notification, user_profile: user_profile, notification_type: 'employee')

      expect(admin_notification.notification_type).to eq('admin')
      expect(employee_notification.notification_type).to eq('employee')
    end

    it 'can be linked to a company' do
      skip 'company_id column not available' unless described_class.column_names.include?('company_id')

      notification = create(:notification, user_profile: user_profile, company_id: company.id)
      expect(notification.company_id).to eq(company.id)
    end
  end
end
