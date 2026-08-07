require 'rails_helper'

RSpec.describe Address, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:addressable) }
  end

  describe 'validations' do
    subject { build(:address) }

    it { is_expected.to validate_presence_of(:address_type).on(:submit_for_review) }

    it { is_expected.to validate_inclusion_of(:country).in_array(%w[US CA]).on(:submit_for_review) }
    it { is_expected.to validate_presence_of(:address_line_1).on(:submit_for_review) }
    it { is_expected.to validate_presence_of(:city).on(:submit_for_review) }
    it { is_expected.to validate_presence_of(:state).on(:submit_for_review) }
    it { is_expected.to validate_presence_of(:zip_code).on(:submit_for_review) }
    it { is_expected.to validate_presence_of(:active_from).on(:submit_for_review) }

    it 'is valid without active_until' do
      address = build(:address, active_until: nil)
      expect(address).to be_valid
    end
  end

  describe 'scopes' do
    let!(:primary_address) { create(:address, address_type: 'primary', addressable: create(:company)) }
    let!(:active_address) do
      create(:address, active_from: 2.days.ago, active_until: 1.day.from_now, addressable: create(:company))
    end
    let!(:inactive_address) do
      create(:address, active_from: 5.days.ago, active_until: 2.days.ago, addressable: create(:company))
    end

    describe '.primary' do
      it 'returns only primary addresses' do
        expect(described_class.primary).to include(primary_address)
      end
    end

    describe '.active' do
      it 'returns only currently active addresses' do
        expect(described_class.active).to include(active_address)
        expect(described_class.active).not_to include(inactive_address)
      end
    end
  end

  describe 'address types' do
    it 'is valid with all required attributes' do
      address = build(:address)
      expect(address).to be_valid
    end

    it 'is valid with country CA' do
      address = build(:address, country: 'CA')
      expect(address).to be_valid
    end

    it 'is invalid without address_type' do
      address = build(:address, address_type: nil)
      address.valid?(:submit_for_review)
      expect(address.errors[:address_type]).to include(BLANK_ERROR)
    end

    it 'is invalid without address_line_1' do
      address = build(:address, address_line_1: nil)
      address.valid?(:submit_for_review)
      expect(address.errors[:address_line_1]).to include(BLANK_ERROR)
    end

    it 'is invalid without city' do
      address = build(:address, city: nil)
      address.valid?(:submit_for_review)
      expect(address.errors[:city]).to include(BLANK_ERROR)
    end

    it 'is invalid without state' do
      address = build(:address, state: nil)
      address.valid?(:submit_for_review)
      expect(address.errors[:state]).to include(BLANK_ERROR)
    end

    it 'is invalid without zip_code' do
      address = build(:address, zip_code: nil)
      address.valid?(:submit_for_review)
      expect(address.errors[:zip_code]).to include(BLANK_ERROR)
    end

    it 'is invalid without active_from' do
      address = build(:address, active_from: nil)
      address.valid?(:submit_for_review)
      expect(address.errors[:active_from]).to include(BLANK_ERROR)
    end

    it 'is invalid without country' do
      address = build(:address, country: nil)
      address.valid?(:submit_for_review)
      expect(address.errors[:country]).to include('is not included in the list')
    end

    it 'is invalid with an invalid country' do
      address = build(:address, country: 'IN')
      address.valid?(:submit_for_review)
      expect(address.errors[:country]).to include('is not included in the list')
    end
  end

  describe 'company with multiple addresses' do
    let(:company) { create(:company) }

    it 'allows a company to have multiple addresses' do
      primary_address = create(:address, addressable: company, address_type: 'primary')
      billing_address = create(:address, addressable: company, address_type: 'billing')
      shipping_address = create(:address, addressable: company, address_type: 'shipping')

      expect(company.addresses.count).to eq(3)
      expect(company.addresses).to include(primary_address, billing_address, shipping_address)
    end

    it 'sets active_until for previous primary address when creating new primary' do
      old_primary = create(:address, addressable: company, address_type: 'primary', active_from: 1.week.ago)
      expect(old_primary.active_until).to be_nil
      expect(old_primary.address_type).to eq('primary')
      new_primary = create(:address, addressable: company, address_type: 'primary', active_from: Time.current)

      old_primary.reload
      expect(old_primary.active_until).to be_present
      expect(new_primary.active_until).to be_nil
      expect(old_primary.address_type).to eq('discarded')
    end
  end
end
