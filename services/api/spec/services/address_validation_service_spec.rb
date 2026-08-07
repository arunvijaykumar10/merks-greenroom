require 'rails_helper'

RSpec.describe AddressValidationService do
  let(:service) { described_class.new }
  let(:valid_address) do
    {
      address_line_1: '630 Ninth Ave, Suite 401',
      city: 'New York',
      state: 'NY',
      zip_code: '10036',
      country: 'US'
    }
  end

  describe '#validate_address' do
    context 'with valid address' do
      before do
        allow(service).to receive(:post).and_return({ success: true, data: { validated: true } })
      end

      it 'returns success response' do
        result = service.validate_address(valid_address)
        expect(result[:success]).to be true
        expect(result[:data]).to be_present
      end
    end

    context 'with invalid address' do
      before do
        allow(service).to receive(:post).and_return({ success: false, status: 400, data: {} })
      end

      it 'returns error response' do
        result = service.validate_address(valid_address)
        expect(result[:success]).to be false
        expect(result[:error]).to eq('Invalid address data')
      end
    end
  end
end
