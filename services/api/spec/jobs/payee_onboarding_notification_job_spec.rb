require 'rails_helper'

RSpec.describe PayeeOnboardingNotificationJob, type: :job do
  let(:company_member) { create(:company_member) }
  let(:external_company_member) { create(:external_company_member) }
  let(:payee_company_member) { create(:payee, payable: company_member) }
  let(:payee_external_member) { create(:payee, payable: external_company_member) }
  let(:onboarding_url) { 'https://example.com/onboard' }
  let(:cc_emails) { ['cc@example.com'] }
  let(:attachments) { [double('attachment', size: 1000)] }
  let(:mail_double) { double('mail', deliver_now: true, message_id: 'test-message-id') }

  before do
    allow(PayeeOnboardingMailer).to receive_messages(self_onboarding_alert: mail_double,
                                                     manual_onboarding_complete: mail_double, custom_message: mail_double)
  end

  describe '#perform' do
    context 'self_onboarding notification' do
      it 'sends self onboarding alert email' do
        described_class.perform_now(payee_company_member.id, :self_onboarding, onboarding_url: onboarding_url)

        expect(PayeeOnboardingMailer).to have_received(:self_onboarding_alert)
          .with(payee_company_member, onboarding_url, attachments: [], cc_emails: [])
      end

      it 'creates email log with correct attributes' do
        expect do
          described_class.perform_now(payee_company_member.id, :self_onboarding, onboarding_url: onboarding_url)
        end.to change(payee_company_member.email_logs, :count).by(1)

        email_log = payee_company_member.email_logs.last
        expect(email_log.subject).to eq('Action Required: Complete Your Onboarding')
        expect(email_log.status).to eq('sent')
        expect(email_log.message_id).to eq('test-message-id')
      end

      it 'includes attachments and cc emails' do
        described_class.perform_now(payee_company_member.id, :self_onboarding,
                                    onboarding_url: onboarding_url, attachments: attachments, cc_emails: cc_emails)

        expect(PayeeOnboardingMailer).to have_received(:self_onboarding_alert)
          .with(payee_company_member, onboarding_url, attachments: attachments, cc_emails: cc_emails)
      end
    end

    context 'manual_complete notification' do
      it 'sends manual onboarding complete email' do
        described_class.perform_now(payee_company_member.id, :manual_complete)

        expect(PayeeOnboardingMailer).to have_received(:manual_onboarding_complete)
          .with(payee_company_member, attachments: [], cc_emails: [])
      end

      it 'creates email log with correct subject' do
        described_class.perform_now(payee_company_member.id, :manual_complete)

        email_log = payee_company_member.email_logs.last
        expect(email_log.subject).to eq('Onboarding Complete - Welcome')
      end
    end

    context 'custom_message notification' do
      let(:custom_subject) { 'Custom Subject' }
      let(:custom_message) { 'Custom message content' }

      it 'sends custom message email' do
        described_class.perform_now(payee_company_member.id, :custom_message,
                                    subject: custom_subject, message: custom_message)

        expect(PayeeOnboardingMailer).to have_received(:custom_message)
          .with(payee_company_member, custom_subject, custom_message, attachments: [], cc_emails: [])
      end

      it 'creates email log with custom subject' do
        described_class.perform_now(payee_company_member.id, :custom_message,
                                    subject: custom_subject, message: custom_message)

        email_log = payee_company_member.email_logs.last
        expect(email_log.subject).to eq(custom_subject)
      end
    end

    context 'external company member' do
      it 'handles external company member payee' do
        described_class.perform_now(payee_external_member.id, :self_onboarding, onboarding_url: onboarding_url)

        expect(PayeeOnboardingMailer).to have_received(:self_onboarding_alert)
          .with(payee_external_member, onboarding_url, attachments: [], cc_emails: [])
      end
    end

    context 'error handling' do
      it 'raises error for unknown notification type in main case statement' do
        expect do
          described_class.perform_now(payee_company_member.id, :invalid_type)
        end.to raise_error(ArgumentError, 'Unknown notification type: invalid_type')
      end

      it 'logs error when payee not found' do
        allow(Rails.logger).to receive(:error)

        expect do
          described_class.perform_now(999_999, :self_onboarding)
        end.not_to raise_error

        expect(Rails.logger).to have_received(:error)
          .with('Payee with ID 999999 not found for onboarding notification')
      end

      it 'updates email log status to failed on error' do
        allow(PayeeOnboardingMailer).to receive(:self_onboarding_alert).and_raise(StandardError, MAIL_ERROR)
        allow(Rails.logger).to receive(:error)

        expect do
          described_class.perform_now(payee_company_member.id, :self_onboarding, onboarding_url: onboarding_url)
        end.to raise_error(StandardError, MAIL_ERROR)

        email_log = payee_company_member.email_logs.last
        expect(email_log.status).to eq('failed')
        expect(email_log.error_message).to eq(MAIL_ERROR)
      end
    end
  end

  describe 'private methods' do
    let(:job) { described_class.new }

    describe '#get_payee_email' do
      it 'returns email for company member' do
        email = job.send(:get_payee_email, payee_company_member)
        expect(email).to eq(payee_company_member.payable.profile.email)
      end

      it 'returns email for external company member' do
        email = job.send(:get_payee_email, payee_external_member)
        expect(email).to eq(payee_external_member.payable.business_profile.email)
      end

      it 'returns nil for unknown payable type' do
        unknown_payee = double('payee', payable_type: 'Unknown')
        email = job.send(:get_payee_email, unknown_payee)
        expect(email).to be_nil
      end
    end

    describe '#create_email_log' do
      it 'creates email log with correct attributes' do
        attachment = double('attachment', size: 500)

        email_log = job.send(:create_email_log, payee_company_member, TEST_EMAIL,
                             cc_emails, [attachment], :self_onboarding)

        expect(email_log.recipient_email).to eq(TEST_EMAIL)
        expect(email_log.cc_emails).to eq(cc_emails)
        expect(email_log.attachment_count).to eq(1)
        expect(email_log.total_attachment_size).to eq(500)
        expect(email_log.status).to eq('pending')
      end

      it 'raises error for unknown notification type in email log creation' do
        expect do
          job.send(:create_email_log, payee_company_member, TEST_EMAIL, [], [], :unknown)
        end.to raise_error(ArgumentError, 'Unknown notification type: unknown')
      end
    end
  end
end
