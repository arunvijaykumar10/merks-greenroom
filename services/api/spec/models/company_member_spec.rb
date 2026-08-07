require 'rails_helper'

RSpec.describe CompanyMember, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:profile).class_name('UserProfile') }
    it { is_expected.to belong_to(:company) }
    it { is_expected.to belong_to(:access_role).optional }
  end

  describe 'validations' do
    # invited_at is set automatically by callback, so we test the callback instead
    subject { build(:company_member) }

    it 'sets invited_at on creation' do
      member = build(:company_member, invited_at: nil)
      member.save
      expect(member.invited_at).to be_present
    end

    it { is_expected.to validate_uniqueness_of(:profile_id).scoped_to(:company_id) }

    describe 'joined_at_after_invited_at' do
      let(:company_member) { build(:company_member, invited_at: 1.hour.ago) }

      context 'when joined_at is after invited_at' do
        before { company_member.joined_at = Time.current }

        it 'is valid' do
          expect(company_member).to be_valid
        end
      end

      context 'when joined_at is before invited_at' do
        before { company_member.joined_at = 2.hours.ago }

        it 'is invalid' do
          expect(company_member).not_to be_valid
          expect(company_member.errors[:joined_at]).to include('must be after invited_at')
        end
      end

      context 'when joined_at is nil' do
        before { company_member.joined_at = nil }

        it 'is valid' do
          expect(company_member).to be_valid
        end
      end
    end
  end

  describe 'scopes' do
    let(:company) { create(:company) }
    let!(:active_member) { create(:company_member, company: company) }
    let!(:inactive_member) { create(:company_member, company: company, discarded_at: Time.current) }
    let!(:invited_member) { create(:company_member, company: company, joined_at: nil) }
    let!(:joined_member) { create(:company_member, :joined, company: company) }

    before do
      allow(Current).to receive(:company).and_return(company)
    end

    describe '.active' do
      it 'returns only active members' do
        expect(described_class.active).to include(active_member, invited_member, joined_member)
        expect(described_class.active).not_to include(inactive_member)
      end
    end

    describe '.inactive' do
      it 'returns only inactive members' do
        expect(described_class.inactive).to include(inactive_member)
        expect(described_class.inactive).not_to include(active_member, invited_member, joined_member)
      end
    end

    describe '.invited' do
      it 'returns only invited members' do
        expect(described_class.invited).to include(invited_member)
        expect(described_class.invited).not_to include(joined_member)
      end
    end

    describe '.joined' do
      it 'returns only joined members' do
        expect(described_class.joined).to include(joined_member)
        expect(described_class.joined).not_to include(invited_member)
      end
    end
  end

  describe 'callbacks' do
    describe '#set_invited_at' do
      context 'when invited_at is not set' do
        let(:company_member) { build(:company_member, invited_at: nil) }

        it 'sets invited_at on create' do
          expect { company_member.save! }.to change(company_member, :invited_at).from(nil)
        end
      end

      context 'when invited_at is already set' do
        let(:invited_at) { 1.hour.ago }
        let(:company_member) { build(:company_member, invited_at: invited_at) }

        it 'does not change invited_at' do
          expect { company_member.save! }.not_to(change(company_member, :invited_at))
          expect(company_member.invited_at.to_i).to eq(invited_at.to_i)
        end
      end
    end
  end

  describe '#mandatory_fields?' do
    let(:company_member) { create(:company_member) }
    let(:profile) { double('profile', mandatory_fields?: true) }
    let(:access_role) { create(:access_role) }

    it 'returns true when access_role and profile mandatory_fields are present' do
      company_member.access_role = access_role
      allow(company_member).to receive(:profile).and_return(profile)

      expect(company_member.mandatory_fields?).to be true
    end

    it 'returns false when access_role is missing' do
      company_member.access_role = nil
      allow(company_member).to receive(:profile).and_return(profile)

      expect(company_member.mandatory_fields?).to be false
    end
  end

  describe '.company_profile_ids' do
    let(:company) { create(:company) }
    let!(:member1) { create(:company_member, company: company) }
    let!(:member2) { create(:company_member, company: company) }

    before do
      allow(Current).to receive(:company).and_return(company)
    end

    it 'returns profile ids for current company members' do
      result = described_class.company_profile_ids
      expect(result).to include(member1.profile_id, member2.profile_id)
    end
  end
end
