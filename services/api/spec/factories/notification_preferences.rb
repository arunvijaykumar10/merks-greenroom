FactoryBot.define do
  factory :notification_preference do
    association :user_profile
    settings { NotificationPreference.default_settings }

    trait :payees_onboarded_enabled do
      settings do
        {
          reminders: { payroll_run: true },
          completion: { payees_onboarded: true }
        }
      end
    end

    trait :payees_onboarded_disabled do
      settings do
        {
          reminders: { payroll_run: true },
          completion: { payees_onboarded: false }
        }
      end
    end
  end
end
