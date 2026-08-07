require 'rails_helper'

RSpec.describe DocumentSettingsController, type: :controller do
  let(:company) { create(:company) }
  let(:document_setting) { create(:document_setting, company: company) }
  let(:valid_params) { { name: 'Union Auth', doc_type: 'union_auth', required: true } }

  before do
    allow(controller).to receive_messages(authorize: true, policy_scope: company.document_settings)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    allow(controller).to receive(:set_company_context)
    allow(Current).to receive_messages(user_profile: double('User', super_admin?: false), company: company)
  end

  describe 'GET #index' do
    it 'returns available documents' do
      get :index, params: { company_id: company.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'GET #show' do
    it 'returns document setting' do
      get :show, params: { company_id: company.id, id: document_setting.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'POST #create' do
    context 'with valid params' do
      it 'creates document setting' do
        expect do
          post :create, params: { company_id: company.id, document_setting: valid_params }
        end.to change(company.document_settings, :count).by(1)
        expect(response).to have_http_status(:created)
      end
    end

    context 'with invalid params' do
      it 'returns errors' do
        post :create, params: { company_id: company.id, document_setting: { name: '' } }
        expect(response).to have_http_status(:unprocessable_entity)
        expect(response.parsed_body).to have_key('errors')
      end
    end
  end

  describe 'PATCH #update' do
    it 'updates document setting' do
      patch :update, params: { company_id: company.id, id: document_setting.id, document_setting: { name: 'Updated' } }
      expect(response).to have_http_status(:ok)
      expect(document_setting.reload.name).to eq('Updated')
    end

    it 'returns errors with invalid params' do
      patch :update, params: { company_id: company.id, id: document_setting.id, document_setting: { name: '' } }
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'DELETE #destroy' do
    it 'destroys document setting' do
      document_setting
      expect do
        delete :destroy, params: { company_id: company.id, id: document_setting.id }
      end.to change(company.document_settings, :count).by(-1)
      expect(response).to have_http_status(:no_content)
    end
  end
end
