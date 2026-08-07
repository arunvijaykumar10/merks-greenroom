require 'rails_helper'

RSpec.describe PayeeChildTrustConfig, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:internal_payee_engagement) }
    it { is_expected.to have_one(:payment_config) }
  end

  describe 'validations' do
    describe 'trust_percentage' do
      context 'when trust data is present' do
        it 'validates presence' do
          config = build(:payee_child_trust_config, trust_percentage: nil)
          expect(config).not_to be_valid
          expect(config.errors[:trust_percentage]).to include("can't be blank")
        end

        it 'validates numericality greater than 0' do
          config = build(:payee_child_trust_config, trust_percentage: 0)
          expect(config).not_to be_valid
          expect(config.errors[:trust_percentage]).to include('must be greater than 0')
        end

        it 'validates numericality less than or equal to 100' do
          config = build(:payee_child_trust_config, trust_percentage: 101)
          expect(config).not_to be_valid
          expect(config.errors[:trust_percentage]).to include('must be less than or equal to 100')
        end

        it 'is valid with percentage between 1 and 100' do
          config = build(:payee_child_trust_config, trust_percentage: 50)
          expect(config).to be_valid
        end
      end
    end

    describe 'only_for_employee_or_contractor' do
      let(:employee_payee) { create(:payee, :employee) }
      let(:contractor_payee) { create(:payee, :contractor) }
      let(:vendor_payee) { create(:payee, :vendor) }

      it 'allows employee payees' do
        engagement = create(:internal_payee_engagement, payee: employee_payee)
        config = build(:payee_child_trust_config, internal_payee_engagement: engagement)
        expect(config).to be_valid
      end

      it 'does not allow vendor payees' do
        engagement = build(:internal_payee_engagement)
        allow(engagement).to receive(:payee).and_return(vendor_payee)
        config = build(:payee_child_trust_config, internal_payee_engagement: engagement)
        expect(config).not_to be_valid
        expect(config.errors[:base]).to include('Child trust is only allowed for employees or contractors')
      end
    end

    describe 'only_for_minors' do
      let(:minor_profile) { create(:user_profile, dob: 16.years.ago) }
      let(:adult_profile) { create(:user_profile, dob: 25.years.ago) }
      let(:minor_payee) { create(:payee, :employee, payable: minor_profile) }
      let(:adult_payee) { create(:payee, :employee, payable: adult_profile) }

      it 'allows minor payees' do
        engagement = create(:internal_payee_engagement, payee: minor_payee)
        config = build(:payee_child_trust_config, internal_payee_engagement: engagement)
        expect(config).to be_valid
      end

      it 'does not allow adult payees' do
        engagement = create(:internal_payee_engagement, payee: adult_payee)
        config = build(:payee_child_trust_config, internal_payee_engagement: engagement)
        expect(config).not_to be_valid
        expect(config.errors[:base]).to include('Child trust is only allowed for minor payees under 18 years old')
      end
    end

    describe 'minimum_percentage_for_minors' do
      let(:minor_profile) { create(:user_profile, dob: 16.years.ago) }
      let(:minor_payee) { create(:payee, :employee, payable: minor_profile) }
      let(:engagement) { create(:internal_payee_engagement, payee: minor_payee) }

      it 'requires at least 15% for minors' do
        config = build(:payee_child_trust_config, internal_payee_engagement: engagement, trust_percentage: 10)
        expect(config).not_to be_valid
        expect(config.errors[:trust_percentage]).to include('must be at least 15% for minors')
      end

      it 'allows 15% or more for minors' do
        config = build(:payee_child_trust_config, internal_payee_engagement: engagement, trust_percentage: 15)
        expect(config).to be_valid
      end
    end
  end

  describe 'factory traits' do
    it 'creates with minimum percentage' do
      config = create(:payee_child_trust_config, :minimum_percentage)
      expect(config.trust_percentage).to eq(15)
    end

    it 'creates with maximum percentage' do
      config = create(:payee_child_trust_config, :maximum_percentage)
      expect(config.trust_percentage).to eq(100)
    end

    it 'creates with payment config' do
      config = create(:payee_child_trust_config, :with_payment_config)
      expect(config.payment_config).to be_present
    end
  end
end
