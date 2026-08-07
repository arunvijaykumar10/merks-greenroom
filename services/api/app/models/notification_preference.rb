class NotificationPreference < ApplicationRecord
  belongs_to :user_profile

  validates :settings, presence: true

  def self.default_settings
    {
      reminders: {
        payroll_run: true
      },
      completion: {
        payees_onboarded: true
      }
    }
  end
end
