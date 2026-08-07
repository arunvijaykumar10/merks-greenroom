require 'rails_helper'

RSpec.describe PayrollScheduleReminderJob, type: :job do
  MESSAGE_NO_REMINDER = 'does not send reminder email'.freeze

  let(:company) { create(:company, approved: true) }
  let(:admin_role) { create(:access_role, role_type: 'admin') }
  let(:admin_user) { create(:user_profile, email: 'admin@example.com') }
  let!(:admin_member) { create(:company_member, company: company, profile: admin_user, access_role: admin_role) }
  let!(:notification_preference) do
    create(:notification_preference, user_profile: admin_user, settings: { reminders: { payroll_run: true } })
  end
  let!(:payroll_config) do
    create(:payroll_config, company: company, frequency: 'weekly', start_date: Date.new(2025, 11, 10))
  end

  before do
    # Mock current date to Monday
    allow(Date).to receive(:current).and_return(Date.new(2025, 11, 17))

    allow(Mailer).to receive(:payroll_reminder).and_return(double(deliver_now: true))

    # Add method to NotificationPreference for test environment
    NotificationPreference.class_eval do
      def payroll_run_reminders_enabled?
        settings.dig('reminders', 'payroll_run') || true
      end
    end
  end

  describe '#perform' do
    context 'when conditions are met for sending reminder' do
      it 'sends schedule reminder email' do
        expect(Mailer).to receive(:payroll_reminder).with(
          company,
          hash_including(
            frequency: 'weekly',
            company_id: company.id,
            payroll_config_id: payroll_config.id
          )
        ).and_return(double(deliver_now: true))

        described_class.perform_now
      end
    end

    context 'when today is not Monday' do
      before do
        allow(Date).to receive(:current).and_return(Date.new(2025, 11, 18)) # Tuesday
      end

      it MESSAGE_NO_REMINDER do
        expect(Mailer).not_to receive(:payroll_reminder)
        described_class.perform_now
      end
    end

    context 'when admin has notifications disabled' do
      before do
        notification_preference.update!(settings: { 'reminders' => { 'payroll_run' => false } })
      end

      it MESSAGE_NO_REMINDER do
        expect(Mailer).not_to receive(:payroll_reminder)
        described_class.perform_now
      end
    end

    context 'when all periods are already paid' do
      let!(:existing_payroll) do
        build(:payroll_run,
              company: company,
              period_start: Date.new(2025, 11, 10),
              period_end: Date.new(2025, 11, 16)).tap { |run| run.save(validate: false) }
      end

      it MESSAGE_NO_REMINDER do
        expect(Mailer).not_to receive(:payroll_reminder)
        described_class.perform_now
      end
    end

    context 'when no unpaid periods exist' do
      before do
        payroll_config.update!(start_date: Date.new(2025, 11, 17)) # same week
      end

      it MESSAGE_NO_REMINDER do
        expect(Mailer).not_to receive(:payroll_reminder)
        described_class.perform_now
      end
    end
  end
end
