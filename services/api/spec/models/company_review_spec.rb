require 'rails_helper'

RSpec.describe CompanyReview, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:company) }
    it { is_expected.to belong_to(:reviewed_by).class_name('UserProfile').optional }
  end

  describe 'validations' do
    subject { build(:company_review) }

    it { is_expected.to validate_presence_of(:status) }

    it {
      expect(subject).to validate_inclusion_of(:status).in_array(%w[draft submitted in_review approved
                                                                    changes_requested])
    }
  end

  describe 'scopes' do
    let!(:draft_review) { create(:company_review, status: 'draft') }
    let!(:submitted_review) { create(:company_review, status: 'submitted') }
    let!(:in_review_review) { create(:company_review, status: 'in_review') }
    let!(:approved_review) { create(:company_review, status: 'approved') }
    let!(:changes_requested_review) { create(:company_review, status: 'changes_requested') }

    describe '.draft' do
      it 'returns only draft reviews' do
        expect(described_class.draft).to include(draft_review)
        expect(described_class.draft).not_to include(submitted_review, approved_review)
      end
    end

    describe '.submitted' do
      it 'returns only submitted reviews' do
        expect(described_class.submitted).to include(submitted_review)
        expect(described_class.submitted).not_to include(draft_review, approved_review)
      end
    end

    describe '.in_review' do
      it 'returns only in_review reviews' do
        expect(described_class.in_review).to include(in_review_review)
        expect(described_class.in_review).not_to include(draft_review, approved_review)
      end
    end

    describe '.approved' do
      it 'returns only approved reviews' do
        expect(described_class.approved).to include(approved_review)
        expect(described_class.approved).not_to include(draft_review, changes_requested_review)
      end
    end

    describe '.changes_requested' do
      it 'returns only changes_requested reviews' do
        expect(described_class.changes_requested).to include(changes_requested_review)
        expect(described_class.changes_requested).not_to include(draft_review, approved_review)
      end
    end
  end

  describe 'instance methods' do
    let(:company_review) { create(:company_review, status: 'in_review') }

    describe '#approve!' do
      let(:reviewer) { create(:user_profile) }

      it 'updates status to approved and sets reviewed_at' do
        company_review.approve!(reviewed_by: reviewer)
        expect(company_review.status).to eq('approved')
        expect(company_review.reviewed_at).not_to be_nil
      end
    end

    describe '#start_review!' do
      let(:reviewer) { create(:user_profile) }
      let(:submitted_review) { create(:company_review, status: 'submitted') }

      it 'updates status to in_review and sets reviewed_by and reviewed_at' do
        submitted_review.start_review!(reviewed_by: reviewer)
        expect(submitted_review.status).to eq('in_review')
        expect(submitted_review.reviewed_by).to eq(reviewer)
        expect(submitted_review.reviewed_at).not_to be_nil
      end
    end

    describe '#request_changes!' do
      let(:reviewer) { create(:user_profile) }

      it 'updates status to changes_requested, sets review_notes and reviewed_at' do
        company_review.request_changes!(reviewed_by: reviewer, notes: 'Not sufficient')
        expect(company_review.status).to eq('changes_requested')
        expect(company_review.review_notes).to eq('Not sufficient')
        expect(company_review.reviewed_at).not_to be_nil
      end
    end
  end

  describe 'callbacks' do
    let(:company_review) { create(:company_review, status: 'draft') }

    before do
      ActiveJob::Base.queue_adapter = :test
    end

    it 'enqueues CompanyApprovalJob when status changes to approved' do
      expect do
        company_review.update(status: 'approved')
      end.to have_enqueued_job(CompanyApprovalJob).with(company_review.company_id)
    end
  end
end
