require 'rails_helper'

RSpec.describe PayeeOnboardingMailer, type: :mailer do
  let(:company) { create(:company, name: TEST_COMPANY) }
  let(:company_member) { create(:company_member) }
  let(:external_company_member) { create(:external_company_member) }
  let(:payee_company_member) { create(:payee, payable: company_member) }
  let(:payee_external_member) { create(:payee, payable: external_company_member) }
  let(:onboarding_url) { 'https://example.com/onboard' }
  let(:cc_emails) { ['cc@example.com'] }

  before do
    allow(payee_company_member.payable).to receive_message_chain(:company, :name).and_return(TEST_COMPANY)
    allow(payee_external_member.payable).to receive_message_chain(:company, :name).and_return(TEST_COMPANY)
  end

  describe '#self_onboarding_alert' do
    context 'when sending valid emails' do
      it 'sends email with correct attributes for company member' do
        mail = described_class.self_onboarding_alert(payee_company_member, onboarding_url)

        expect(mail.to).to eq([payee_company_member.payable.profile.email])
        expect(mail.subject).to eq("Action Required: Complete Your Onboarding - #{TEST_COMPANY}")
      end

      it 'includes cc emails when provided' do
        mail = described_class.self_onboarding_alert(payee_company_member, onboarding_url, cc_emails: cc_emails)

        expect(mail.cc).to eq(cc_emails)
      end

      it 'handles external company member' do
        mail = described_class.self_onboarding_alert(payee_external_member, onboarding_url)

        expect(mail.to).to eq([payee_external_member.payable.business_profile.email])
      end

      it 'processes valid attachments' do
        attachment = { filename: TEST_PDF, content: 'test content' }

        expect do
          described_class.self_onboarding_alert(payee_company_member, onboarding_url, attachments: [attachment])
        end
          .not_to raise_error
      end
    end

    context 'when handling invalid attachments' do
      it 'raises error with too many attachments' do
        attachments = (1..6).map { |i| "file#{i}.pdf" }
        allow(File).to receive(:size).and_return(1000)

        expect do
          described_class.self_onboarding_alert(payee_company_member, onboarding_url,
                                                attachments: attachments).deliver_now
        end
          .to raise_error(ArgumentError, 'Too many attachments (max 5)')
      end

      it 'raises error with oversized attachment' do
        large_attachment = double('attachment', size: 26.megabytes + 1)

        expect do
          described_class.self_onboarding_alert(payee_company_member, onboarding_url,
                                                attachments: [large_attachment]).deliver_now
        end
          .to raise_error(ArgumentError, 'Attachment too large (max 26214400 bytes)')
      end

      it 'raises error when total size exceeds limit' do
        attachments = [double('attachment', size: 15.megabytes), double('attachment', size: 15.megabytes)]

        expect do
          described_class.self_onboarding_alert(payee_company_member, onboarding_url,
                                                attachments: attachments).deliver_now
        end
          .to raise_error(ArgumentError, 'Total attachments too large (max 26214400 bytes)')
      end
    end
  end

  describe '#manual_onboarding_complete' do
    context 'when sending completion emails' do
      it 'sends completion email with correct subject' do
        mail = described_class.manual_onboarding_complete(payee_company_member)

        expect(mail.subject).to eq("Onboarding Complete - Welcome to #{TEST_COMPANY}")
        expect(mail.to).to eq([payee_company_member.payable.profile.email])
      end

      it 'includes cc emails' do
        mail = described_class.manual_onboarding_complete(payee_company_member, cc_emails: cc_emails)

        expect(mail.cc).to eq(cc_emails)
      end
    end

    context 'when handling attachment errors' do
      it 'raises error with invalid attachments' do
        attachments = (1..6).map { |i| "file#{i}.pdf" }
        allow(File).to receive(:size).and_return(1000)

        expect do
          described_class.manual_onboarding_complete(payee_company_member, attachments: attachments).deliver_now
        end
          .to raise_error(ArgumentError, 'Too many attachments (max 5)')
      end
    end
  end

  describe '#custom_message' do
    let(:subject) { 'Custom Subject' }
    let(:message) { 'Custom message content' }

    context 'when sending custom messages' do
      it 'sends custom message with provided subject and content' do
        mail = described_class.custom_message(payee_company_member, subject, message)

        expect(mail.subject).to eq(subject)
        expect(mail.to).to eq([payee_company_member.payable.profile.email])
      end

      it 'returns mail delivery object' do
        mail = described_class.custom_message(payee_company_member, subject, message)

        expect(mail).to be_a(ActionMailer::MessageDelivery)
      end
    end

    context 'when handling message errors' do
      it 'raises error with invalid attachments' do
        large_attachment = double('attachment', size: 30.megabytes)

        expect do
          described_class.custom_message(payee_company_member, subject, message,
                                         attachments: [large_attachment]).deliver_now
        end
          .to raise_error(ArgumentError)
      end
    end
  end

  describe 'private methods' do
    describe '#payee_display_name' do
      it 'returns full name for company member' do
        mailer = described_class.new
        mailer.instance_variable_set(:@payee, payee_company_member)

        expect(mailer.send(:payee_display_name)).to eq(payee_company_member.payable.profile.full_name)
      end

      it 'returns business name for external member' do
        mailer = described_class.new
        mailer.instance_variable_set(:@payee, payee_external_member)

        expect(mailer.send(:payee_display_name)).to eq(payee_external_member.payable.business_profile.company_name)
      end

      it 'returns default for unknown type' do
        unknown_payee = double('payee', payable_type: 'Unknown')
        mailer = described_class.new
        mailer.instance_variable_set(:@payee, unknown_payee)

        expect(mailer.send(:payee_display_name)).to eq('Payee')
      end
    end

    describe '#payee_email' do
      it 'returns nil for unknown payable type' do
        unknown_payee = double('payee', payable_type: 'Unknown')
        mailer = described_class.new
        mailer.instance_variable_set(:@payee, unknown_payee)

        expect(mailer.send(:payee_email)).to be_nil
      end
    end

    describe '#validate_attachments' do
      let(:mailer) { described_class.new }

      it 'passes with valid attachments' do
        attachments = [{ filename: TEST_PDF, content: 'small content' }]

        expect { mailer.send(:validate_attachments, attachments) }.not_to raise_error
      end

      it 'handles file path attachments' do
        allow(File).to receive(:size).and_return(1000)

        expect { mailer.send(:validate_attachments, ['path/to/file']) }.not_to raise_error
      end
    end

    describe '#process_attachment' do
      let(:mailer) { described_class.new }
      let(:mail_obj) { double('mail', attachments: {}) }

      it 'processes temp file attachment' do
        attachment = { filename: TEST_PDF, temp_path: TMP_TEST_PATH, content_type: 'application/pdf' }
        expanded_path = Rails.root.join('tmp/test.pdf').to_s
        allow(File).to receive(:exist?).with(TMP_TEST_PATH).and_return(true)
        allow(File).to receive(:expand_path).with(TMP_TEST_PATH).and_return(expanded_path)
        allow(File).to receive(:read).with(expanded_path).and_return('file content')
        allow(File).to receive(:delete).with(TMP_TEST_PATH)

        mailer.send(:process_attachment, attachment, mail_obj)
        expect(mail_obj.attachments[TEST_PDF]).to eq({ mime_type: 'application/pdf', content: 'file content' })
      end

      it 'processes direct content attachment' do
        attachment = { filename: TEST_TXT, content: 'direct content' }

        mailer.send(:process_attachment, attachment, mail_obj)
        expect(mail_obj.attachments[TEST_TXT]).to eq('direct content')
      end
    end

    describe '#process_temp_file_attachment' do
      let(:mailer) { described_class.new }
      let(:mail_obj) { double('mail', attachments: {}) }

      it 'processes temp file without content type' do
        attachment = { temp_path: TMP_TEST_PATH }
        expanded_path = Rails.root.join('tmp/test.txt').to_s
        allow(File).to receive(:expand_path).with(TMP_TEST_PATH).and_return(expanded_path)
        allow(File).to receive(:read).with(expanded_path).and_return('content')
        allow(File).to receive(:delete).with(TMP_TEST_PATH)

        mailer.send(:process_temp_file_attachment, attachment, TEST_TXT, mail_obj)
        expect(mail_obj.attachments[TEST_TXT]).to eq('content')
      end
    end

    describe '#process_direct_content_attachment' do
      let(:mailer) { described_class.new }
      let(:mail_obj) { double('mail', attachments: {}) }

      it 'skips empty content' do
        attachment = { content: '' }

        mailer.send(:process_direct_content_attachment, attachment, TEST_TXT, mail_obj)
        expect(mail_obj.attachments).to be_empty
      end
    end

    describe '#add_attachments_to_mail' do
      let(:mailer) { described_class.new }
      let(:mail_obj) { double('mail', attachments: {}) }

      it 'returns early when attachments are blank' do
        mailer.send(:add_attachments_to_mail, [], mail_obj)
        expect(mail_obj.attachments).to be_empty
      end

      it 'processes hash attachments and skips non-hash attachments' do
        attachments = [{ filename: TEST_TXT, content: 'content' }, 'not_a_hash']

        mailer.send(:add_attachments_to_mail, attachments, mail_obj)
        expect(mail_obj.attachments[TEST_TXT]).to eq('content')
      end
    end

    describe '#revocation_notice' do
      it 'sends revocation email with correct subject and body' do
        mailer = described_class.new
        mail = mailer.send(:revocation_notice, 'test@example.com', 'Original Subject', TEST_COMPANY)

        expect(mail.to).to eq(['test@example.com'])
        expect(mail.subject).to eq('REVOKED: Original Subject')
        expect(mail.body.to_s).to include("This email has been revoked by #{TEST_COMPANY}")
      end
    end
  end
end
