require 'rails_helper'

RSpec.describe BusinessProfile, type: :model do
  describe 'associations' do
    it { is_expected.to have_many(:external_company_members) }
    it { is_expected.to have_many(:addresses).dependent(:destroy) }
    it { is_expected.to accept_nested_attributes_for(:addresses).allow_destroy(true) }
  end

  describe 'validations' do
    subject { build(:business_profile) }

    it { is_expected.to validate_presence_of(:email) }

    it { is_expected.to validate_uniqueness_of(:email).scoped_to(:discarded_at) }
    it { is_expected.to allow_value('test@example.com').for(:email) }
    it { is_expected.not_to allow_value('invalid_email').for(:email) }
  end

  describe 'email validation' do
    let(:business_profile) { build(:business_profile) }

    context 'with valid email' do
      it 'is valid' do
        business_profile.email = 'valid@example.com'
        expect(business_profile).to be_valid
      end
    end

    context 'with invalid email' do
      it 'is invalid' do
        business_profile.email = 'invalid_email'
        expect(business_profile).not_to be_valid
        expect(business_profile.errors[:email]).to include('is invalid')
      end
    end
  end

  describe 'nested attributes' do
    let(:business_profile) { create(:business_profile) }

    it 'accepts nested attributes for addresses' do
      address_attributes = {
        addresses_attributes: [
          {
            address_type: 'primary',
            address_line_1: '123 Main St',
            city: 'Test City',
            state: 'CA',
            zip_code: '12345',
            country: 'US',
            active_from: Time.current
          }
        ]
      }

      expect do
        business_profile.update!(address_attributes)
      end.to change { business_profile.addresses.count }.by(1)
    end
  end

  describe '#mandatory_fields?' do
    let(:business_profile) { create(:business_profile) }
    let(:address) { double('address', mandatory_fields?: true) }

    it 'returns true when all required fields and primary address are present' do
      business_profile.update!(
        company_name: 'Test Company',
        fein: '12-3456789',
        email: 'test@example.com'
      )
      allow(business_profile.addresses).to receive_message_chain(:primary, :first).and_return(address)

      expect(business_profile.mandatory_fields?).to be true
    end

    it 'returns false when required fields are missing' do
      business_profile.update!(company_name: nil)
      expect(business_profile.mandatory_fields?).to be false
    end
  end
end
