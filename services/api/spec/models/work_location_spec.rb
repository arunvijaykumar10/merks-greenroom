require 'rails_helper'

RSpec.describe WorkLocation, type: :model do
  describe 'associations' do
    it { is_expected.to have_one(:address).dependent(:destroy) }
    it { is_expected.to accept_nested_attributes_for(:address) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_presence_of(:description) }
  end

  describe 'scopes' do
    describe '.active' do
      it 'returns only kept work locations' do
        kept_location = described_class.create!(name: 'HQ', description: 'Main office')
        discarded_location = described_class.create!(name: 'Old Branch', description: 'Closed')
        discarded_location.discard

        expect(described_class.active).to include(kept_location)
        expect(described_class.active).not_to include(discarded_location)
      end
    end
  end

  describe '#full_address' do
    let(:work_location) { described_class.create!(name: 'HQ', description: 'Main office') }

    it 'returns nil if no address' do
      expect(work_location.full_address).to be_nil
    end

    it 'returns formatted address if address exists' do
      work_location.create_address!(
        address_line_1: '123 Main St',
        address_line_2: 'Suite 100',
        city: 'Metropolis',
        state: 'NY',
        zip_code: '12345',
        country: 'US',
        active_from: Time.zone.today
      )

      expect(work_location.full_address).to eq('123 Main St, Suite 100, Metropolis, NY, 12345')
    end

    it 'ignores blank parts in the address' do
      work_location.create_address!(
        address_line_1: '123 Main St',
        address_line_2: '',
        city: nil,
        state: 'NY',
        zip_code: '12345',
        country: 'US',
        active_from: Time.zone.today
      )

      expect(work_location.full_address).to eq('123 Main St, NY, 12345')
    end
  end
end
