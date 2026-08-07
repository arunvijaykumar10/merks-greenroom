require 'rails_helper'

RSpec.describe SecureParams, type: :controller do
  INVALID_TEST_MESSAGE = 'Invalid test'.freeze
  controller(ApplicationController) do
    include described_class

    skip_before_action :require_authentication
    skip_after_action :verify_authorized
    skip_after_action :verify_policy_scoped

    def test_validate_numeric_id
      return unless validate_numeric_id(:test_id)

      render json: { status: 'success' }
    end

    def test_sanitize_for_log
      sanitized = sanitize_for_log(params[:input])
      render json: { sanitized: sanitized }
    end

    def test_find_company_scoped_payee
      payee = find_company_scoped_payee(params[:payee_id])
      render json: { payee_id: payee.id }
    end

    def test_find_with_custom_company
      payee = find_company_scoped_payee(params[:payee_id], Company.find(params[:company_id]))
      render json: { payee_id: payee.id }
    end
  end

  let(:company) { build_stubbed(:company) }
  let(:user_profile) { build_stubbed(:user_profile) }

  before do
    routes.draw do
      post 'test_validate_numeric_id' => 'anonymous#test_validate_numeric_id'
      post 'test_sanitize_for_log' => 'anonymous#test_sanitize_for_log'
      post 'test_find_company_scoped_payee' => 'anonymous#test_find_company_scoped_payee'
      post 'test_find_with_custom_company' => 'anonymous#test_find_with_custom_company'
    end

    allow(controller).to receive(:current_company).and_return(company)
  end

  describe '#validate_numeric_id' do
    context 'with valid numeric ID' do
      it 'returns true for positive integer' do
        post :test_validate_numeric_id, params: { test_id: '123' }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['status']).to eq('success')
      end

      it 'returns true for zero' do
        post :test_validate_numeric_id, params: { test_id: '0' }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['status']).to eq('success')
      end
    end

    context 'with invalid ID' do
      it 'returns error for non-numeric string' do
        post :test_validate_numeric_id, params: { test_id: 'abc' }

        expect(response).to have_http_status(:bad_request)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq(INVALID_TEST_MESSAGE)
      end

      it 'returns error for negative number' do
        post :test_validate_numeric_id, params: { test_id: '-123' }

        expect(response).to have_http_status(:bad_request)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq(INVALID_TEST_MESSAGE)
      end

      it 'returns error for decimal number' do
        post :test_validate_numeric_id, params: { test_id: '12.34' }

        expect(response).to have_http_status(:bad_request)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq(INVALID_TEST_MESSAGE)
      end

      it 'returns error for empty string' do
        post :test_validate_numeric_id, params: { test_id: '' }

        expect(response).to have_http_status(:bad_request)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq(INVALID_TEST_MESSAGE)
      end

      it 'returns error for nil' do
        post :test_validate_numeric_id, params: {}

        expect(response).to have_http_status(:bad_request)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq(INVALID_TEST_MESSAGE)
      end
    end
  end

  describe '#sanitize_for_log' do
    it 'removes carriage returns and newlines' do
      post :test_sanitize_for_log, params: { input: "test\r\nstring\nwith\rbreaks" }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['sanitized']).to eq('test  string with breaks')
    end

    it 'strips whitespace' do
      post :test_sanitize_for_log, params: { input: '  test string  ' }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['sanitized']).to eq('test string')
    end

    it 'handles nil input' do
      post :test_sanitize_for_log, params: {}

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['sanitized']).to eq('')
    end

    it 'converts non-string input to string' do
      post :test_sanitize_for_log, params: { input: 123 }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['sanitized']).to eq('123')
    end
  end

  describe '#find_company_scoped_payee' do
    let(:real_company) { create(:company) }
    let(:company_member) { create(:company_member, company: real_company) }
    let(:payee) { create(:payee, payable: company_member) }
    let(:other_company) { create(:company) }
    let(:other_company_member) { create(:company_member, company: other_company) }
    let(:other_payee) { create(:payee, payable: other_company_member) }

    before do
      allow(controller).to receive(:current_company).and_return(real_company)
    end

    context 'when payee belongs to current company' do
      it 'returns the payee' do
        post :test_find_company_scoped_payee, params: { payee_id: payee.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['payee_id']).to eq(payee.id)
      end
    end

    context 'when payee belongs to different company' do
      it 'returns empty result' do
        post :test_find_company_scoped_payee, params: { payee_id: other_payee.id }
        expect(response).to have_http_status(:not_found)
      end
    end

    context 'when payee does not exist' do
      it 'returns not found' do
        post :test_find_company_scoped_payee, params: { payee_id: 99_999 }
        expect(response).to have_http_status(:not_found)
      end
    end

    context 'with external company member' do
      let(:external_member) { create(:external_company_member, company: real_company) }
      let(:external_payee) { create(:payee, payable: external_member) }

      it 'returns the external payee' do
        post :test_find_company_scoped_payee, params: { payee_id: external_payee.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['payee_id']).to eq(external_payee.id)
      end
    end

    context 'with custom company parameter' do
      let(:custom_company) { create(:company) }
      let(:custom_member) { create(:company_member, company: custom_company) }
      let(:custom_payee) { create(:payee, payable: custom_member) }

      it 'uses the provided company for scoping' do
        post :test_find_with_custom_company, params: {
          payee_id: custom_payee.id,
          company_id: custom_company.id
        }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['payee_id']).to eq(custom_payee.id)
      end
    end
  end

  describe 'direct method testing' do
    let(:test_company) { create(:company) }

    before do
      controller.instance_variable_set(:@company, test_company)
      allow(controller).to receive(:current_company).and_return(test_company)
    end

    describe '#validate_numeric_id' do
      it 'returns true for valid numeric ID' do
        allow(controller).to receive(:params).and_return({ test_id: '123' })
        result = controller.send(:validate_numeric_id, :test_id)
        expect(result).to be true
      end

      it 'returns false and renders error for invalid ID' do
        allow(controller).to receive(:params).and_return({ test_id: 'abc' })
        allow(controller).to receive(:render)

        result = controller.send(:validate_numeric_id, :test_id)

        expect(result).to be false
        expect(controller).to have_received(:render).with(
          json: { status: 'error', message: INVALID_TEST_MESSAGE },
          status: :bad_request
        )
      end
    end

    describe '#sanitize_for_log' do
      it 'sanitizes input correctly' do
        result = controller.send(:sanitize_for_log, "test\r\nstring\nwith\rbreaks")
        expect(result).to eq('test  string with breaks')
      end
    end

    describe '#find_company_scoped_payee' do
      let(:company_member) { create(:company_member, company: test_company) }
      let(:payee) { create(:payee, payable: company_member) }

      it 'finds payee scoped to company' do
        result = controller.send(:find_company_scoped_payee, payee.id)
        expect(result).to eq(payee)
      end
    end
  end
end
