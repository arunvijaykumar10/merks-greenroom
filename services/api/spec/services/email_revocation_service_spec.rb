require 'rails_helper'

RSpec.describe EmailRevocationService do
  EMAIL_CANNOT_BE_REVOKED = 'Email cannot be revoked'.freeze

  let(:payee) { create(:payee, :complete_employee) }
  let(:company) { payee.payable.company }
  let(:email_log) { create_email_log(status: :sent) }

  def create_email_log(attributes = {})
    EmailLog.create!({
      payee: payee,
      recipient_email: 'test@example.com',
      subject: 'Test Email Subject',
      message_id: SecureRandom.uuid,
      status: :pending
    }.merge(attributes))
  end

  before do
    # Add the missing company method to InternalPayeeEngagement for testing
    InternalPayeeEngagement.class_eval do
      def company
        # Return the company through the payee's payable relationship
        payee&.payable&.company
      end
    end

    # Stub the revocation_notice method on the PayeeOnboardingMailer class
    PayeeOnboardingMailer.define_singleton_method(:revocation_notice) do |*_args|
      double('mail', deliver_now: true)
    end
  end

  describe '.revoke_email' do
    context 'positive cases' do
      it 'successfully revokes a sent email' do
        result = described_class.revoke_email(email_log.id)

        expect(result[:success]).to be true
        expect(result[:message]).to eq 'Email revoked successfully'
        expect(email_log.reload.status).to eq 'revoked'
        expect(email_log.revoked_at).to be_present
      end

      it 'sends revocation notice to recipient' do
        expect(PayeeOnboardingMailer).to receive(:revocation_notice)
          .with(email_log.recipient_email, email_log.subject, company.name)
          .and_return(double('mail', deliver_now: true))

        described_class.revoke_email(email_log.id)
      end
    end

    context 'negative cases' do
      it 'fails when email log is not found' do
        result = described_class.revoke_email(999_999)

        expect(result[:success]).to be false
        expect(result[:error]).to eq 'Email log not found'
      end

      it 'fails when email cannot be revoked (not sent)' do
        pending_email = create_email_log(status: :pending)

        result = described_class.revoke_email(pending_email.id)

        expect(result[:success]).to be false
        expect(result[:error]).to eq EMAIL_CANNOT_BE_REVOKED
        expect(pending_email.reload.status).to eq 'pending'
      end

      it 'fails when email is already revoked' do
        revoked_email = create_email_log(status: :revoked, revoked_at: 1.hour.ago)

        result = described_class.revoke_email(revoked_email.id)

        expect(result[:success]).to be false
        expect(result[:error]).to eq EMAIL_CANNOT_BE_REVOKED
      end

      it 'fails when email has failed status' do
        failed_email = create_email_log(status: :failed)

        result = described_class.revoke_email(failed_email.id)

        expect(result[:success]).to be false
        expect(result[:error]).to eq EMAIL_CANNOT_BE_REVOKED
      end

      it 'handles general exceptions gracefully' do
        allow(EmailLog).to receive(:find).and_raise(StandardError.new('Database error'))

        result = described_class.revoke_email(email_log.id)

        expect(result[:success]).to be false
        expect(result[:error]).to eq 'Database error'
      end

      it 'continues processing even if revocation notice fails to send' do
        mail_double = double('mail')
        allow(mail_double).to receive(:deliver_now).and_raise(StandardError.new('Mail error'))
        allow(PayeeOnboardingMailer).to receive(:revocation_notice).and_return(mail_double)
        allow(Rails.logger).to receive(:error)

        result = described_class.revoke_email(email_log.id)

        expect(result[:success]).to be true
        expect(result[:message]).to eq 'Email revoked successfully'
        expect(email_log.reload.status).to eq 'revoked'
        expect(Rails.logger).to have_received(:error).with('Failed to send revocation notice: Mail error')
      end
    end
  end
end
