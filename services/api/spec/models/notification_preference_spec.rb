require 'rails_helper'

RSpec.describe NotificationPreference, type: :model do
  let(:user_profile) { create(:user_profile) }

  describe '.default_settings' do
    it 'returns default notification settings' do
      result = described_class.default_settings

      expect(result).to eq({
                             reminders: {
                               payroll_run: true
                             },
                             completion: {
                               payees_onboarded: true
                             }
                           })
    end
  end

  describe '#payroll_run_reminders_enabled?' do
    it 'returns true when setting is true' do
      preference = create(:notification_preference, user_profile: user_profile,
                                                    settings: { reminders: { payroll_run: true } })
      expect(preference.payroll_run_reminders_enabled?).to be true
    end

    it 'returns false when setting is false' do
      preference = create(:notification_preference, user_profile: user_profile,
                                                    settings: { reminders: { payroll_run: false } })
      expect(preference.payroll_run_reminders_enabled?).to be false
    end

    it 'returns true when setting is missing (default)' do
      preference = create(:notification_preference, user_profile: user_profile, settings: {})
      expect(preference.payroll_run_reminders_enabled?).to be true
    end
  end

  describe '#payees_onboarded_notifications_enabled?' do
    it 'returns true when setting is true' do
      preference = create(:notification_preference, user_profile: user_profile,
                                                    settings: { completion: { payees_onboarded: true } })
      expect(preference.payees_onboarded_notifications_enabled?).to be true
    end

    it 'returns false when setting is false' do
      preference = create(:notification_preference, user_profile: user_profile,
                                                    settings: { completion: { payees_onboarded: false } })
      expect(preference.payees_onboarded_notifications_enabled?).to be false
    end

    it 'returns true when setting is missing (default)' do
      preference = create(:notification_preference, user_profile: user_profile, settings: {})
      expect(preference.payees_onboarded_notifications_enabled?).to be true
    end
  end
end
