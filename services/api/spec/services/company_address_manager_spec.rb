require 'rails_helper'

RSpec.describe CompanyAddressManager do
  let(:company) { create(:company) }
  let(:manager) { described_class.new(company) }
  let(:address_params) do
    { address_line_1: '123 Main St', city: 'Test City', state: 'TS', zip_code: '12345', address_type: 'primary',
      country: 'US' }
  end
  let(:current_time) { Time.current }

  before do
    allow(Time).to receive(:current).and_return(current_time)
  end

  describe '#initialize' do
    it 'sets the company instance variable' do
      expect(manager.instance_variable_get(:@company)).to eq(company)
    end
  end

  describe '#add_address' do
    let(:company_addresses) { double('company_addresses') }
    let(:current_addresses) { double('current_addresses') }

    before do
      allow(company).to receive(:company_addresses).and_return(company_addresses)
      allow(company_addresses).to receive(:current).and_return(current_addresses)
    end

    it 'wraps operations in a transaction and creates address' do
      allow(current_addresses).to receive(:update_all)
      allow(company_addresses).to receive(:create!)

      expect(Company).to receive(:transaction).and_yield
      expect(current_addresses).to receive(:update_all).with(active_until: current_time)
      expect(company_addresses).to receive(:create!).with(address_params.merge(active_from: current_time))

      manager.add_address(address_params)
    end

    it 'calls deactivate_current_addresses before creating new address' do
      allow(company_addresses).to receive(:create!)
      expect(manager).to receive(:deactivate_current_addresses).ordered
      expect(company_addresses).to receive(:create!).ordered

      manager.add_address(address_params)
    end

    it 'merges active_from timestamp with params' do
      allow(current_addresses).to receive(:update_all)
      expect(company_addresses).to receive(:create!).with(hash_including(active_from: current_time))

      manager.add_address(address_params)
    end

    it 'rolls back transaction if create! fails' do
      allow(current_addresses).to receive(:update_all)
      allow(company_addresses).to receive(:create!).and_raise(ActiveRecord::RecordInvalid)

      expect { manager.add_address(address_params) }.to raise_error(ActiveRecord::RecordInvalid)
    end

    it 'rolls back transaction if deactivate_current_addresses fails' do
      allow(current_addresses).to receive(:update_all).and_raise(StandardError)

      expect { manager.add_address(address_params) }.to raise_error(StandardError)
    end
  end

  describe '#deactivate_current_addresses' do
    let(:current_addresses) { double('current_addresses') }

    before do
      allow(company).to receive_message_chain(:company_addresses, :current).and_return(current_addresses)
    end

    it 'updates all current addresses with active_until timestamp' do
      expect(current_addresses).to receive(:update_all).with(active_until: current_time)

      manager.deactivate_current_addresses
    end

    it 'handles case when no current addresses exist' do
      allow(current_addresses).to receive(:update_all).and_return(0)
      expect(current_addresses).to receive(:update_all).with(active_until: current_time)

      manager.deactivate_current_addresses
    end

    it 'propagates database errors' do
      allow(current_addresses).to receive(:update_all).and_raise(ActiveRecord::StatementInvalid)

      expect { manager.deactivate_current_addresses }.to raise_error(ActiveRecord::StatementInvalid)
    end
  end
end
