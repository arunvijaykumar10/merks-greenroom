require 'rails_helper'

RSpec.describe AuditLog, type: :model do
  describe 'enums' do
    it do
      expect(subject).to define_enum_for(:action)
        .with_values(
          created: 0,
          updated: 1,
          approved: 2,
          rejected: 3,
          deleted: 4,
          submitted: 5,
          start_review: 6,
          changes_requested: 7
        )
    end
  end

  describe 'associations' do
    it { is_expected.to belong_to(:user).with_foreign_key(:changed_by).optional(true).class_name('UserProfile') }
    it { is_expected.to belong_to(:entity).optional(true) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:entity_type) }
    it { is_expected.to validate_presence_of(:entity_id) }
    it { is_expected.to validate_presence_of(:action) }
  end

  describe 'scopes' do
    let!(:old_log) { create(:audit_log, created_at: 2.days.ago) }
    let!(:recent_log) { create(:audit_log, created_at: 1.hour.ago) }

    describe '.recent' do
      let!(:old_log)    { create(:audit_log, created_at: 2.days.ago) }
      let!(:recent_log) { create(:audit_log, created_at: 1.hour.ago) }

      it 'orders by created_at descending' do
        logs = described_class.where(id: [old_log.id, recent_log.id]).recent
        expect(logs).to eq([recent_log, old_log])
      end
    end

    describe '.for_entity' do
      it 'filters by entity_type and entity_id' do
        log = create(:audit_log, entity_type: 'Company', entity_id: 123)
        _other = create(:audit_log, entity_type: 'Company', entity_id: 456)

        expect(described_class.for_entity('Company', 123)).to contain_exactly(log)
      end
    end
  end

  describe '#activity_message' do
    context 'when entity_type is CompanyReview' do
      let(:audit_log) do
        build(:audit_log, entity_type: 'CompanyReview', change_details: { 'company_name' => 'Acme Inc.' })
      end

      it 'returns submitted message' do
        audit_log.action = 'submitted'
        expect(audit_log.activity_message).to eq('Acme Inc. Submitted for Review')
      end

      it 'returns approved message' do
        audit_log.action = 'approved'
        expect(audit_log.activity_message).to eq('Acme Inc. Approved')
      end

      it 'falls back for unknown actions' do
        audit_log.action = 'created'
        expect(audit_log.activity_message).to eq('Acme Inc. created')
      end
    end

    context 'when entity_type is Company' do
      it 'handles document_uploaded' do
        audit_log = build(:audit_log, entity_type: 'Company', action: :updated,
                                      change_details: { 'action' => 'document_uploaded', 'company_name' => 'Beta Corp' })

        expect(audit_log.activity_message).to eq('Beta Corp - Company Signature Uploaded')
      end

      it 'handles normal action' do
        audit_log = build(:audit_log, entity_type: 'Company', action: :approved,
                                      change_details: { 'company_name' => 'Beta Corp' })

        expect(audit_log.activity_message).to eq('Company Beta Corp is Approved')
      end
    end

    context 'when entity_type is Payee' do
      let(:base_details) { { 'company_name' => 'Zeta LLC' } }

      it 'handles tax_profile_created' do
        audit_log = build(:audit_log, entity_type: 'Payee', action: :created,
                                      change_details: base_details.merge('action' => 'tax_profile_created'))

        expect(audit_log.activity_message).to eq('Zeta LLC -  Payee Tax Profile Created')
      end

      it 'handles payment_config_updated' do
        audit_log = build(:audit_log, entity_type: 'Payee', action: :updated,
                                      change_details: base_details.merge('action' => 'payment_config_updated'))

        expect(audit_log.activity_message).to eq('Zeta LLC -  Payee Payment Config Updated')
      end

      it 'handles document_uploaded' do
        audit_log = build(:audit_log, entity_type: 'Payee', action: :created,
                                      change_details: base_details.merge('action' => 'document_uploaded', 'document_type' => 'id_proof'))

        expect(audit_log.activity_message).to eq('Zeta LLC -  Payee Id proof Uploaded')
      end

      it 'falls back for other actions' do
        audit_log = build(:audit_log, entity_type: 'Payee', action: :rejected,
                                      change_details: base_details)

        expect(audit_log.activity_message).to eq('Zeta LLC - Payee Rejected')
      end
    end

    context 'when entity_type is unknown' do
      it 'returns default message' do
        audit_log = build(:audit_log, entity_type: 'OtherEntity', action: :created)

        expect(audit_log.activity_message).to eq('OtherEntity Created')
      end
    end
  end
end
