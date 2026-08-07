require 'rails_helper'

RSpec.describe Current, type: :model do
  describe 'attributes' do
    it 'can set and get user_profile' do
      described_class.user_profile = 'user1'
      expect(described_class.user_profile).to eq('user1')
    end

    it 'can set and get company' do
      described_class.company = 'company1'
      expect(described_class.company).to eq('company1')
    end

    it 'can set and get request_id' do
      described_class.request_id = REQUEST_ID
      expect(described_class.request_id).to eq(REQUEST_ID)
    end

    it 'can set and get user_agent' do
      described_class.user_agent = 'agent1'
      expect(described_class.user_agent).to eq('agent1')
    end

    it 'can set and get ip_address' do
      described_class.ip_address = '<test_ip>'
      expect(described_class.ip_address).to eq('<test_ip>')
    end
  end

  describe 'set_current_attributes' do
    let(:controller) { ApplicationController.new }
    let(:request) { double('request', __id__: REQUEST_ID, user_agent: 'test-agent', ip: '<mock_ip>') }
    let(:user) { double('user') }
    let(:company) { double('company') }

    before do
      allow(controller).to receive_messages(request: request, current_user: user, current_company: company)
    end

    it 'sets all current attributes correctly' do
      controller.send(:set_current_attributes)

      expect(described_class.company).to eq(company)
      expect(described_class.user_profile).to eq(user)
      expect(described_class.request_id).to eq(REQUEST_ID)
      expect(described_class.user_agent).to eq('test-agent')
      expect(described_class.ip_address).to eq('<mock_ip>')
    end
  end
end
