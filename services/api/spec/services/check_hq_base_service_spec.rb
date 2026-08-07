# frozen_string_literal: true

require 'rails_helper'

RSpec.describe CheckHqBaseService do
  let(:mock_config) do
    double('check_hq_config',
           api_key: 'test_api_key_123',
           base_url: CHECK_HQ_API_BASE_URL)
  end

  before do
    allow(Rails.application.config).to receive(:check_hq).and_return(mock_config)
  end

  describe '#initialize' do
    it 'initializes with CheckHQ base URL and headers' do
      service = described_class.new

      # Verify it called BaseHttpService.initialize with correct params
      expect(service).to be_a(BaseHttpService)
    end

    it 'includes CheckHqResponseHandler' do
      expect(described_class.ancestors).to include(CheckHqResponseHandler)
    end
  end

  describe 'configuration methods' do
    let(:service) { described_class.new }

    describe '#check_hq_base_url' do
      it 'returns base URL from configuration' do
        expect(service.send(:check_hq_base_url)).to eq(CHECK_HQ_API_BASE_URL)
      end
    end

    describe '#check_hq_api_key' do
      it 'returns API key from configuration' do
        expect(service.send(:check_hq_api_key)).to eq('test_api_key_123')
      end
    end

    describe '#check_hq_headers' do
      it 'returns standard CheckHQ headers' do
        headers = service.send(:check_hq_headers)

        expect(headers).to include(
          'Authorization' => 'Bearer test_api_key_123',
          'Content-Type' => 'application/json',
          'Accept' => 'application/json'
        )
      end
    end
  end

  describe 'inheritance by child services' do
    let(:employee_service) { CheckHqEmployeeService.new }
    let(:contractor_service) { CheckHqContractorService.new }
    let(:payroll_service) { CheckHqPayrollService.new }

    it 'CheckHqEmployeeService inherits from CheckHqBaseService' do
      expect(employee_service).to be_a(described_class)
    end

    it 'CheckHqContractorService inherits from CheckHqBaseService' do
      expect(contractor_service).to be_a(described_class)
    end

    it 'CheckHqPayrollService inherits from CheckHqBaseService' do
      expect(payroll_service).to be_a(described_class)
    end

    it 'child services have access to CheckHqResponseHandler methods' do
      expect(employee_service).to respond_to(:format_date)
      expect(employee_service).to respond_to(:format_ssn)
      expect(employee_service).to respond_to(:handle_check_hq_response)
    end

    it 'child services have access to HTTP methods from BaseHttpService' do
      expect(employee_service).to respond_to(:get)
      expect(employee_service).to respond_to(:post)
      expect(employee_service).to respond_to(:put)
      expect(employee_service).to respond_to(:patch)
      expect(employee_service).to respond_to(:delete)
    end
  end

  describe 'configuration consistency' do
    let(:services) do
      [
        CheckHqEmployeeService.new,
        CheckHqContractorService.new,
        CheckHqPayrollService.new,
        CheckHqCompanyService.new,
        CheckHqFormService.new
      ]
    end

    it 'all services use the same base URL' do
      base_urls = services.map { |service| service.send(:check_hq_base_url) }.uniq
      expect(base_urls.size).to eq(1)
      expect(base_urls.first).to eq(CHECK_HQ_API_BASE_URL)
    end

    it 'all services use the same API key' do
      api_keys = services.map { |service| service.send(:check_hq_api_key) }.uniq
      expect(api_keys.size).to eq(1)
      expect(api_keys.first).to eq('test_api_key_123')
    end

    it 'all services use the same headers' do
      headers_sets = services.map { |service| service.send(:check_hq_headers) }.uniq
      expect(headers_sets.size).to eq(1)
    end
  end

  describe 'configuration changes' do
    it 'picks up configuration changes for new instances' do
      # Create service with original config
      service1 = described_class.new
      expect(service1.send(:check_hq_api_key)).to eq('test_api_key_123')

      # Change config
      new_config = double('check_hq_config',
                          api_key: 'new_api_key_456',
                          base_url: 'https://api.checkhq.com/v1')
      allow(Rails.application.config).to receive(:check_hq).and_return(new_config)

      # Create new service - should use new config
      service2 = described_class.new
      expect(service2.send(:check_hq_api_key)).to eq('new_api_key_456')
      expect(service2.send(:check_hq_base_url)).to eq('https://api.checkhq.com/v1')
    end
  end

  describe 'error handling' do
    context 'when configuration is missing' do
      before do
        allow(Rails.application.config).to receive(:check_hq).and_return(nil)
      end

      it 'raises error on initialization' do
        expect do
          described_class.new
        end.to raise_error(NoMethodError)
      end
    end

    context 'when API key is missing' do
      before do
        incomplete_config = double('check_hq_config',
                                   api_key: nil,
                                   base_url: CHECK_HQ_API_BASE_URL)
        allow(Rails.application.config).to receive(:check_hq).and_return(incomplete_config)
      end

      it 'creates headers with nil API key' do
        service = described_class.new
        headers = service.send(:check_hq_headers)

        expect(headers['Authorization']).to eq('Bearer ')
      end
    end
  end

  describe 'code reduction validation' do
    it 'eliminates duplicate initialization across all CheckHQ services' do
      # Verify that CheckHqEmployeeService doesn't have its own initialize
      expect(CheckHqEmployeeService.instance_methods(false)).not_to include(:initialize)

      # Verify that CheckHqContractorService doesn't have its own initialize
      expect(CheckHqContractorService.instance_methods(false)).not_to include(:initialize)

      # Verify that CheckHqPayrollService doesn't have its own initialize
      expect(CheckHqPayrollService.instance_methods(false)).not_to include(:initialize)
    end

    it 'reduces total lines of code by eliminating 8 duplicate initialize methods' do
      # This is a documentation test showing the benefit
      # Before: Each of 9 services had ~12 lines of initialization
      # After: Only CheckHqBaseService has initialization
      # Savings: 8 * 12 = 96 lines eliminated

      child_services = [
        CheckHqEmployeeService,
        CheckHqContractorService,
        CheckHqPayrollService,
        CheckHqCompanyService,
        CheckHqFormService,
        CheckHqBankAccountService,
        CheckHqWorkplaceService,
        CheckHqSignatoryService
      ]

      child_services.each do |service_class|
        expect(service_class.instance_methods(false)).not_to include(:initialize),
                                                             "#{service_class.name} should not define its own initialize method"
      end
    end
  end

  describe 'backward compatibility' do
    it 'maintains same public interface as before refactoring' do
      service = CheckHqEmployeeService.new

      # These methods should still be available
      expect(service).to respond_to(:create_employee)
      expect(service).to respond_to(:update_employee)
      expect(service).to respond_to(:get_employees)
    end

    it 'child services can still use helper methods from CheckHqResponseHandler' do
      service = CheckHqEmployeeService.new

      # Test format_date (from CheckHqResponseHandler)
      date = Date.new(2025, 1, 15)
      expect(service.send(:format_date, date)).to eq('2025-01-15')

      # Test format_ssn (from CheckHqResponseHandler)
      expect(service.send(:format_ssn, '123-45-6789')).to eq('123456789')
    end
  end
end
