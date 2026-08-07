require 'rails_helper'

RSpec.describe Payee, type: :model do
  describe '#onboarding_complete?' do
    context 'when payee_type is employee' do
      let(:payee) { create(:payee, :employee) }

      it 'returns true when all employee requirements are met' do
        allow(payee).to receive_messages(
          payable: double(present?: true, is_a?: true, mandatory_fields?: true),
          internal_payee_engagement: double(mandatory_fields?: true),
          all_tax_profiles_submitted?: true,
          payment_config: double(mandatory_fields?: true),
          work_location: double(present?: true),
          job_start_date: Date.current
        )
        allow(payee).to receive(:document?).with('w4_form').and_return(true)
        allow(payee).to receive(:document?).with('i9_form').and_return(true)
        allow(payee).to receive_messages(direct_deposit_authorization_complete?: true, child_trust_authorization_complete?: true, agent_manager_authorization_complete?: true, representatives_onboarding_complete?: true)

        expect(payee.onboarding_complete?).to be true
      end
    end

    context 'when payee_type is vendor' do
      let(:payee) { create(:payee, :vendor) }

      it 'returns true when all vendor requirements are met' do
        payable = double(present?: true, instance_of?: true, mandatory_fields?: true)
        allow(payable).to receive(:instance_of?).with(ExternalCompanyMember).and_return(true)
        allow(payee).to receive_messages(
          payable: payable,
          all_tax_profiles_submitted?: true,
          payment_config: double(mandatory_fields?: true)
        )
        allow(payee).to receive(:document?).with('w9_form').and_return(true)
        allow(payee).to receive(:direct_deposit_authorization_complete?).and_return(true)

        expect(payee.onboarding_complete?).to be true
      end
    end

    context 'when payee_type is contractor' do
      let(:payee) { create(:payee, :contractor) }

      it 'returns true when all contractor requirements are met' do
        payable = double(
          present?: true,
          instance_of?: false,
          profile: double(mandatory_fields?: true),
          mandatory_fields?: true
        )
        allow(payable).to receive(:instance_of?).with(ExternalCompanyMember).and_return(false)
        allow(payee).to receive_messages(
          payable: payable,
          payment_config: double(mandatory_fields?: true),
          all_tax_profiles_submitted?: true
        )
        allow(payee).to receive(:document?).with('w9_form').and_return(true)
        allow(payee).to receive(:direct_deposit_authorization_complete?).and_return(true)

        expect(payee.onboarding_complete?).to be true
      end
    end

    context 'when payee_type is loanout' do
      let(:payee) { create(:payee, :loanout) }

      it 'returns true when all loanout requirements are met' do
        user_profile = double(mandatory_fields?: true)
        payable = double(
          present?: true,
          mandatory_fields?: true,
          user_profile: user_profile
        )
        allow(payee).to receive_messages(
          payable: payable,
          internal_payee_engagement: double(mandatory_fields?: true),
          all_tax_profiles_submitted?: true,
          payment_config: double(mandatory_fields?: true),
          work_location: double(present?: true),
          job_start_date: Date.current
        )
        allow(payee).to receive(:document?).with('w9_form').and_return(true)
        allow(payee).to receive(:direct_deposit_authorization_complete?).and_return(true)

        expect(payee.onboarding_complete?).to be true
      end
    end

    context 'when payee_type is unknown' do
      let(:payee) { build(:payee) }

      it 'returns false' do
        allow(payee).to receive(:payee_type).and_return('unknown')
        expect(payee.onboarding_complete?).to be false
      end
    end
  end

  describe '#check_and_update_onboarded_status' do
    let(:payee) { create(:payee) }

    it 'enqueues PayeeOnboardingJob with payee id' do
      expect(PayeeOnboardingJob).to receive(:perform_later).with(payee.id)
      payee.check_and_update_onboarded_status
    end
  end

  describe '#send_manual_onboarding_complete' do
    let(:payee) { create(:payee) }

    it 'enqueues notification job when can receive email' do
      allow(payee).to receive(:can_receive_email?).and_return(true)
      expect(PayeeOnboardingNotificationJob).to receive(:perform_later).with(
        payee.id, :manual_complete, attachments: [], cc_emails: []
      )

      result = payee.send_manual_onboarding_complete
      expect(result).to be true
    end

    it 'returns false when cannot receive email' do
      allow(payee).to receive(:can_receive_email?).and_return(false)
      expect(payee.send_manual_onboarding_complete).to be false
    end
  end

  describe '#send_custom_message' do
    let(:payee) { create(:payee) }

    it 'enqueues notification job when valid parameters' do
      allow(payee).to receive(:can_receive_email?).and_return(true)
      expect(PayeeOnboardingNotificationJob).to receive(:perform_later).with(
        payee.id, :custom_message, subject: 'Test', message: 'Message', attachments: [], cc_emails: []
      )

      result = payee.send_custom_message(subject: 'Test', message: 'Message')
      expect(result).to be true
    end

    it 'returns false when cannot receive email' do
      allow(payee).to receive(:can_receive_email?).and_return(false)
      result = payee.send_custom_message(subject: 'Test', message: 'Message')
      expect(result).to be false
    end

    it 'returns false when subject is blank' do
      allow(payee).to receive(:can_receive_email?).and_return(true)
      result = payee.send_custom_message(subject: '', message: 'Message')
      expect(result).to be false
    end
  end

  describe '#send_self_onboarding_alert' do
    let(:payee) { create(:payee) }

    it 'enqueues notification job when can receive email' do
      allow(payee).to receive(:can_receive_email?).and_return(true)
      expect(PayeeOnboardingNotificationJob).to receive(:perform_later).with(
        payee.id, :self_onboarding, onboarding_url: 'http://test.com', attachments: [], cc_emails: []
      )

      result = payee.send(:send_self_onboarding_alert, 'http://test.com')
      expect(result).to be true
    end
  end

  describe '#can_receive_email?' do
    context 'when payable_type is CompanyMember' do
      let(:payee) { create(:payee) }

      it 'returns true when profile email is present' do
        profile = double(email: 'test@example.com')
        payable = double(profile: profile)
        allow(payee).to receive_messages(payable_type: 'CompanyMember', payable: payable)
        allow(profile.email).to receive(:present?).and_return(true)

        expect(payee.send(:can_receive_email?)).to be true
      end
    end

    context 'when payable_type is ExternalCompanyMember' do
      let(:payee) { create(:payee) }

      it 'returns true when business profile email is present' do
        business_profile = double(email: 'test@example.com')
        payable = double(business_profile: business_profile)
        allow(payee).to receive_messages(payable_type: 'ExternalCompanyMember', payable: payable)
        allow(business_profile.email).to receive(:present?).and_return(true)

        expect(payee.send(:can_receive_email?)).to be true
      end
    end

    context 'when payable_type is unknown' do
      let(:payee) { create(:payee) }

      it 'returns false' do
        allow(payee).to receive(:payable_type).and_return('Unknown')
        expect(payee.send(:can_receive_email?)).to be false
      end
    end
  end

  describe 'discard callbacks' do
    let(:payee) { create(:payee) }
    let(:engagement) { double('engagement') }
    let(:tax_profiles) { double('tax_profiles') }
    let(:payment_config) { double('payment_config') }
    let(:payee_tax_forms) { double('payee_tax_forms') }
    let(:documents) { double('documents', payee_tax_forms: payee_tax_forms) }

    before do
      allow(payee).to receive_messages(internal_payee_engagement: engagement, tax_profiles: tax_profiles,
                                       payment_config: payment_config, documents: documents)
    end

    describe '#discard_associations' do
      it 'discards all associated records' do
        expect(engagement).to receive(:discard)
        expect(tax_profiles).to receive(:discard_all)
        expect(payment_config).to receive(:discard)
        expect(payee_tax_forms).to receive(:without_discarded).and_return([double(discard: true)])

        payee.send(:discard_associations)
      end
    end

    describe '#undiscard_associations' do
      it 'undiscards all associated records' do
        expect(engagement).to receive(:undiscard)
        expect(tax_profiles).to receive(:undiscard_all)
        expect(payment_config).to receive(:undiscard)
        expect(payee_tax_forms).to receive(:discarded).and_return([double(undiscard: true)])

        payee.send(:undiscard_associations)
      end
    end
  end

  describe '#update_audit' do
    let(:payee) { create(:payee, :employee) }

    before do
      user_profile = create(:user_profile)
      allow(Current).to receive(:user_profile).and_return(user_profile)
    end

    it 'creates audit log when payee is updated' do
      allow(AuditLogService).to receive(:create_log)
      payee.update!(i9_data: { 'document_number' => '123', 'document_issuing_authority' => 'DMV' })

      expect(AuditLogService).to have_received(:create_log).with(
        entity_type: 'Payee',
        entity_id: payee.id,
        action: :updated,
        changed_by: Current.user_profile.id,
        change_details: hash_including('i9_data' => { 'document_number' => '123',
                                                      'document_issuing_authority' => 'DMV' })
      )
    end
  end

  describe '#document?' do
    let(:payee) { create(:payee) }
    let(:documents) { double('documents') }
    let(:payee_tax_forms) { double('payee_tax_forms') }

    before do
      allow(payee).to receive(:documents).and_return(documents)
      allow(documents).to receive(:payee_tax_forms).and_return(payee_tax_forms)
    end

    it 'returns true when document exists' do
      expect(payee_tax_forms).to receive(:exists?).with(document_type: 'w4_form').and_return(true)
      expect(payee.document?('w4_form')).to be true
    end
  end

  describe 'validations' do
    describe 'i9_data_only_for_employee' do
      it 'adds error when non-employee has i9_data' do
        payee = build(:payee, :contractor, i9_data: { 'test' => 'value' })
        expect(payee).not_to be_valid
        expect(payee.errors[:i9_data]).to include('is only allowed for employee')
      end
    end
  end

  describe '#loanout?' do
    it 'returns true when payee_type is loanout' do
      payee = build(:payee, payee_type: 'loanout')
      expect(payee.loanout?).to be true
    end
  end

  describe '#vendor?' do
    it 'returns true when payee_type is vendor' do
      payee = build(:payee, payee_type: 'vendor')
      expect(payee.vendor?).to be true
    end
  end

  describe '#contractor?' do
    it 'returns true when payee_type is contractor' do
      payee = build(:payee, payee_type: 'contractor')
      expect(payee.contractor?).to be true
    end
  end
end
