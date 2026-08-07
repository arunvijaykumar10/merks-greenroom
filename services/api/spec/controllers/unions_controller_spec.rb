require 'rails_helper'

RSpec.describe UnionsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:union) { create(:union) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    allow(controller).to receive_messages(authenticate_user: true, set_company_context: true)
  end

  describe '#index' do
    it 'uses policy_scope and authorizes' do
      expect(controller).to receive(:policy_scope).with(Union).and_call_original
      expect(controller).to receive(:authorize).with(Union).and_call_original
      get :index
      expect(response).to have_http_status(:ok)
    end
  end

  describe '#show' do
    it 'authorizes union' do
      expect(controller).to receive(:authorize).with(union).and_call_original
      get :show, params: { id: union.id }
      expect(response).to have_http_status(:ok)
    end

    it 'returns bad request for invalid union ID format' do
      get :show, params: { id: 'invalid-id' }
      expect(response).to have_http_status(:bad_request)
      expect(response.parsed_body).to eq({
                                           'status' => 'error',
                                           'message' => 'Invalid union ID'
                                         })
    end

    it 'returns not found for non-existent union ID' do
      get :show, params: { id: 999_999 }
      expect(response).to have_http_status(:not_found)
      expect(response.parsed_body).to eq({
                                           'status' => 'error',
                                           'message' => 'Union not found'
                                         })
    end
  end
end
