require 'rails_helper'

RSpec.describe ExternalCompanyMember, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:company) }
    it { is_expected.to belong_to(:business_profile) }
    it { is_expected.to belong_to(:user_profile).optional }
  end

  describe 'soft delete' do
    let(:external_member) { create(:external_company_member) }

    it 'can be discarded' do
      external_member.discard
      expect(external_member).to be_discarded
    end

    it 'can be undiscarded' do
      external_member.discard
      external_member.undiscard
      expect(external_member).not_to be_discarded
    end
  end

  describe '#mandatory_fields?' do
    let(:external_member) { create(:external_company_member) }

    it 'returns true when business_profile has mandatory fields' do
      allow(external_member.business_profile).to receive(:mandatory_fields?).and_return(true)
      expect(external_member.mandatory_fields?).to be true
    end
  end

  describe '.company_profile_ids' do
    let(:company) { create(:company) }
    let(:external_member) { create(:external_company_member, company: company) }

    before do
      allow(Current).to receive(:company).and_return(company)
      external_member # create the record
    end

    it 'returns business_profile_ids for current company' do
      result = described_class.company_profile_ids
      expect(result).to include(external_member.business_profile_id)
    end
  end
end
