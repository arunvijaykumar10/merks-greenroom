# frozen_string_literal: true

require 'rails_helper'

RSpec.describe JwtService do
  describe '.encode' do
    it 'encodes payload with expiration' do
      payload = { user_id: 1, company_id: 5 }
      token = described_class.encode(payload)

      expect(token).to be_present
      expect(token.split('.').length).to eq(3) # JWT has 3 parts
    end

    it 'includes expiration in payload' do
      payload = { user_id: 1, company_id: 5 }
      exp_time = 1.hour.from_now
      token = described_class.encode(payload, exp_time)

      decoded = described_class.decode(token)
      expect(decoded['exp']).to eq(exp_time.to_i)
    end
  end

  describe '.decode' do
    it 'decodes valid token' do
      payload = { user_id: 1, company_id: 5, email: 'test@example.com' }
      token = described_class.encode(payload)

      decoded = described_class.decode(token)
      expect(decoded['user_id']).to eq(1)
      expect(decoded['company_id']).to eq(5)
      expect(decoded['email']).to eq('test@example.com')
    end

    it 'returns nil for invalid token' do
      result = described_class.decode('invalid.token.here')
      expect(result).to be_nil
    end

    it 'returns nil for expired token' do
      payload = { user_id: 1, company_id: 5 }
      token = described_class.encode(payload, 1.second.ago)

      sleep 0.1 # Ensure token is expired
      result = described_class.decode(token)
      expect(result).to be_nil
    end

    it 'returns nil for blank token' do
      expect(described_class.decode(nil)).to be_nil
      expect(described_class.decode('')).to be_nil
    end
  end
end
