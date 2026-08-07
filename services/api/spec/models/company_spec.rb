require 'rails_helper'

RSpec.describe Company, type: :model do
  include ActiveJob::TestHelper

  describe 'associations' do
    it { is_expected.to belong_to(:tenant) }
    it { is_expected.to belong_to(:owned_by).class_name('UserProfile') }
    it { is_expected.to have_many(:company_members).dependent(:destroy) }
    it { is_expected.to have_many(:user_profiles).through(:company_members).source(:profile) }
    it { is_expected.to have_one(:bank_config).dependent(:destroy) }
    it { is_expected.to have_many(:company_union_configuration).dependent(:destroy) }
    it { is_expected.to have_many(:addresses).dependent(:destroy) }
    it { is_expected.to have_one(:payroll_config).dependent(:destroy) }
    it { is_expected.to have_one(:company_review).dependent(:destroy) }
    it { is_expected.to have_one(:primary_address) }
    it { is_expected.to have_many(:documents).dependent(:destroy) }
  end

  describe 'validations' do
    subject { build(:company) }

    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_presence_of(:code) }
    it { is_expected.to validate_uniqueness_of(:code) }

    context 'on :submit_for_review' do
      it { is_expected.to validate_inclusion_of(:signature_type).in_array(%w[single double]).on(:submit_for_review) }
      it { is_expected.to validate_presence_of(:primary_address).on(:submit_for_review) }
      # Signature validation now handled through documents association

      it 'validates presence of secondary_signature if signature_type is double' do
        company = build(:company, signature_type: 'double')
        company.valid?(:submit_for_review)
        expect(company.errors[:secondary_signature]).to include("can't be blank")
      end
    end

    context 'on :approval' do
      it { is_expected.to validate_presence_of(:name).on(:approval) }
      it { is_expected.to validate_presence_of(:code).on(:approval) }
      it { is_expected.to validate_presence_of(:fein).on(:approval) }
      it { is_expected.to validate_presence_of(:company_type).on(:approval) }
      it { is_expected.to validate_presence_of(:phone).on(:approval) }
      it { is_expected.to validate_presence_of(:primary_address).on(:approval) }
      # Signature validation now handled through documents association

      it 'validates presence of secondary_signature if signature_type is double' do
        company = build(:company, signature_type: 'double')
        company.valid?(:approval)
        expect(company.errors[:secondary_signature]).to include("can't be blank")
      end
    end

    describe 'custom validation: validate_all_referenced_tables_complete' do
      let(:company) { build(:company) }

      context 'when bank_config is missing' do
        it ADDS_ERROR do
          company.bank_config = nil
          company.valid?(:approval)
          expect(company.errors[:bank_config]).to include(MUST_BE_PRESENT_AND_COMPLETE)
        end
      end

      context 'when bank_config is not complete' do
        it ADDS_ERROR do
          incomplete_bank_config = double('BankConfig', complete?: false)
          allow(company).to receive(:bank_config).and_return(incomplete_bank_config)
          company.valid?(:approval)
          expect(company.errors[:bank_config]).to include(MUST_BE_PRESENT_AND_COMPLETE)
        end
      end

      context 'when payroll_config is missing' do
        it ADDS_ERROR do
          company.payroll_config = nil
          company.valid?(:approval)
          expect(company.errors[:payroll_config]).to include(MUST_BE_PRESENT_AND_COMPLETE)
        end
      end

      context 'when addresses are missing' do
        it ADDS_ERROR do
          allow(company).to receive(:addresses).and_return([])
          company.valid?(:approval)
          expect(company.errors[:addresses]).to include('must have at least one address')
        end
      end

      context 'when union configuration is missing' do
        it ADDS_ERROR do
          allow(company).to receive(:company_union_configuration).and_return([])
          company.valid?(:approval)
          expect(company.errors[:company_union_configuration]).to include('must have union configuration')
        end
      end

      # Signature validation tests moved to documents association
    end
  end

  describe 'scopes' do
    let!(:active_company) { create(:company) }
    let!(:inactive_company) { create(:company, discarded_at: Time.current) }
    let!(:approved_company) { create(:company, approved: true) }
    let!(:pending_company) { create(:company, approved: false) }

    describe '.active' do
      it 'returns only active companies' do
        expect(described_class.active).to include(active_company)
        expect(described_class.active).not_to include(inactive_company)
      end

      it 'uses kept scope' do
        expect(described_class.active.to_a).to eq(described_class.kept.where(suspended: false).to_a)
      end
    end

    describe '.approved' do
      it 'returns only approved companies' do
        expect(described_class.approved).to include(approved_company)
        expect(described_class.approved).not_to include(pending_company)
      end
    end

    describe '.pending_approval' do
      it 'returns only companies pending approval' do
        expect(described_class.pending_approval).to include(pending_company)
        expect(described_class.pending_approval).not_to include(approved_company)
      end
    end
  end

  describe 'class methods' do
    describe '.ransackable_attributes' do
      it 'returns allowed attributes for ransack' do
        expect(described_class.ransackable_attributes).to eq(%w[name code company_type created_at suspended])
      end
    end

    describe '.ransackable_associations' do
      it 'returns allowed associations for ransack' do
        expect(described_class.ransackable_associations).to eq(%w[owned_by company_review])
      end
    end
  end

  describe 'instance methods' do
    describe '#validate_for_review' do
      let(:company) do
        build(:company, name: 'Test', code: 'TEST', fein: '123456789', company_type: 'LLC', phone: '555-1234',
                        filling_status: 'complete')
      end
      let(:bank_config) { double('BankConfig', filling_status: 'complete') }
      let(:payroll_config) { double('PayrollConfig', filling_status: 'complete') }
      let(:union_config) { double('CompanyUnionConfiguration', filling_status: 'complete') }
      let(:union_collection) { double('Collection', first: union_config) }
      let(:signature) { double('Signature', present?: true) }

      before do
        allow(company).to receive_messages(bank_config: bank_config, payroll_config: payroll_config,
                                           company_union_configuration: union_collection, signature: signature)
        allow(company).to receive(:valid?).with(:submit_for_review).and_return(true)
      end

      it 'returns true when all tables are complete and valid for review' do
        expect(company.validate_for_review).to be true
      end

      it 'returns false when bank_config is not complete' do
        allow(bank_config).to receive(:filling_status).and_return('incomplete')
        expect(company.validate_for_review).to be false
      end

      it 'returns false when company filling_status is not complete' do
        company.filling_status = 'incomplete'
        expect(company.validate_for_review).to be false
      end

      it 'returns false when signature is not present' do
        allow(signature).to receive(:present?).and_return(false)
        expect(company.validate_for_review).to be false
      end
    end

    describe '#update_filling_status' do
      it 'sets status to incomplete when no fields are filled' do
        company = build(:company)
        company.assign_attributes(name: nil, code: nil, fein: nil, company_type: nil, phone: nil)
        company.save(validate: false)
        expect(company.filling_status).to eq('incomplete')
      end

      it 'sets status to complete when all fields are filled' do
        company = create(:company, name: 'Test Complete', code: 'TEST-COMPLETE', fein: '98-7654321', company_type: 'LLC', phone: '555-1234')
        expect(company.filling_status).to eq('complete')
      end

      it 'sets status to partially_complete when some fields are filled' do
        company = create(:company, name: 'Test', code: 'TEST-PARTIAL', fein: nil, company_type: nil, phone: nil)
        expect(company.filling_status).to eq('partially_complete')
      end
    end

    describe '#submit_for_review!' do
      it 'updates existing company_review status if valid for review' do
        company = create(:company)
        allow(company).to receive(:validate_for_review).and_return(true)
        expect(company.company_review.status).to eq('draft')
        company.submit_for_review!
        expect(company.company_review.reload.status).to eq('submitted')
      end

      it 'returns false if not valid for review' do
        company = create(:company)
        allow(company).to receive(:validate_for_review).and_return(false)
        expect(company.submit_for_review!).to be false
      end

      it 'returns false when company is already submitted' do
        company = create(:company)
        company.company_review.update!(status: 'submitted')
        expect(company.submit_for_review!).to be false
        expect(company.errors[:base]).to include('Company is already submitted for review')
      end

      it 'returns false when company is in review' do
        company = create(:company)
        company.company_review.update!(status: 'in_review')
        expect(company.submit_for_review!).to be false
        expect(company.errors[:base]).to include('Company is currently under review')
      end

      it 'returns false when company is already approved' do
        company = create(:company)
        company.company_review.update!(status: 'approved')
        expect(company.submit_for_review!).to be false
        expect(company.errors[:base]).to include('Company is already approved')
      end

      it 'handles resubmission from changes_requested status' do
        company = create(:company)
        company.company_review.update!(status: 'changes_requested')
        allow(company).to receive(:validate_for_review).and_return(true)
        expect(company.submit_for_review!).to be true
      end

      it 'handles ActiveRecord::RecordInvalid exception' do
        company = create(:company)
        allow(company).to receive(:validate_for_review).and_return(true)
        allow(company.company_review).to receive(:update!).and_raise(ActiveRecord::RecordInvalid.new(company))
        expect(company.submit_for_review!).to be false
      end
    end

    describe '#review_status_info' do
      it 'returns draft if company has draft review' do
        company = create(:company)
        expect(company.review_status_info[:status]).to eq('draft')
      end
    end

    describe 'approval flow' do
      it 'approves company and all related configs through review' do
        company = create(:company)
        bank_config = create(:bank_config, company: company)
        payroll_config = create(:payroll_config, company: company)
        union_config = create(:company_union_configuration, company: company)
        company_review = create(:company_review, company: company, status: 'in_review')
        reviewer = create(:user_profile)

        perform_enqueued_jobs do
          company_review.approve!(reviewed_by: reviewer)
        end
        sleep 5
        expect(company.reload.approved).to be true
        expect(bank_config.reload.approved).to be true
        expect(payroll_config.reload.approved).to be true
        expect(union_config.reload.approved).to be true
      end
    end
  end

  describe '#available_documents' do
    let(:company) { create(:company) }

    it 'returns standard documents without required key' do
      result = company.available_documents
      standard_docs = result.select { |doc| doc[:source] == :standard }

      expect(standard_docs.size).to eq(Company::STANDARD_DOCUMENT_TYPES.size)
      standard_docs.each do |doc|
        expect(doc.keys).to contain_exactly(:name, :doc_type, :source)
        expect(doc[:source]).to eq(:standard)
      end
    end

    it 'returns custom documents with required key and id' do
      custom_doc = create(:document_setting, company: company, name: 'Union Auth', doc_type: 'union_auth',
                                             required: true)

      result = company.available_documents
      custom_docs = result.select { |doc| doc[:source] == :custom }

      expect(custom_docs.size).to eq(1)
      expect(custom_docs.first).to include(
        id: custom_doc.id,
        name: 'Union Auth',
        doc_type: 'union_auth',
        required: true,
        source: :custom
      )
    end

    it 'combines standard and custom documents' do
      create(:document_setting, company: company)

      result = company.available_documents
      standard_count = result.count { |doc| doc[:source] == :standard }
      custom_count = result.count { |doc| doc[:source] == :custom }

      expect(standard_count).to eq(Company::STANDARD_DOCUMENT_TYPES.size)
      expect(custom_count).to eq(1)
    end
  end
end
