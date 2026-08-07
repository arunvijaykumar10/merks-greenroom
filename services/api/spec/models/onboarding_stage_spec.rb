require 'rails_helper'

RSpec.describe OnboardingStage, type: :model do
  let(:user_profile) { create(:user_profile, phone_no: '1234567890') }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:onboarding_stage) { create(:onboarding_stage, stageable: company) }

  describe 'associations' do
    it { is_expected.to belong_to(:stageable) }
    it { is_expected.to belong_to(:updated_by).class_name('UserProfile').optional }
  end

  describe 'validations' do
    it { is_expected.to validate_inclusion_of(:status).in_array(OnboardingStage::STATUSES) }
    it { is_expected.to validate_presence_of(:stage_key) }
  end

  describe '#mark_completed!' do
    it 'marks stage as completed with timestamp' do
      onboarding_stage.mark_completed!

      expect(onboarding_stage.status).to eq('completed')
      expect(onboarding_stage.completed_at).to be_present
    end
  end

  describe '#mark_skipped!' do
    it 'marks stage as skipped with timestamp' do
      onboarding_stage.mark_skipped!

      expect(onboarding_stage.status).to eq('skipped')
      expect(onboarding_stage.skipped_at).to be_present
    end
  end

  describe 'status predicates' do
    it 'returns correct status predicates' do
      pending_stage = build(:onboarding_stage, status: 'pending')
      completed_stage = build(:onboarding_stage, status: 'completed')
      skipped_stage = build(:onboarding_stage, status: 'skipped')

      expect(pending_stage).to be_pending
      expect(completed_stage).to be_completed
      expect(skipped_stage).to be_skipped
    end
  end
end
