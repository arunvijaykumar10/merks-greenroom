require 'rails_helper'

RSpec.describe BusinessProfilesController, type: :controller do
  render_views
  let(:business_profile) { create(:business_profile) }
  let(:valid_params) do
    {
      business_profile: {
        email: TEST_EMAIL,
        company_name: 'Test Company',
        fein: '12-3456789'
      }
    }
  end

  before do
    allow(controller).to receive(:require_authentication)
    allow(controller).to receive(:set_company_context)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    allow(controller).to receive_messages(authorize: true, policy_scope: BusinessProfile.all)
  end

  describe '#index' do
    it 'assigns all business profiles and renders index' do
      get :index, format: :json
      expect(controller.instance_variable_get(:@business_profiles)).to eq(BusinessProfile.all)
      expect(response).to have_http_status(:ok)
    end
  end

  describe '#existing_user' do
    let!(:external_member_profile) { create(:business_profile) }
    let!(:regular_profile) { create(:business_profile) }

    before do
      allow(ExternalCompanyMember).to receive(:company_profile_ids).and_return([external_member_profile.id])
    end

    it 'returns business profiles excluding external company members' do
      get :existing_user, format: :json
      expect(response).to have_http_status(:ok)
    end

    it 'filters out profiles that are external company members' do
      allow(controller).to receive(:policy_scope).and_return([external_member_profile, regular_profile])
      get :existing_user, format: :json
      assigned_profiles = controller.instance_variable_get(:@business_profiles)
      expect(assigned_profiles).to include(regular_profile)
      expect(assigned_profiles).not_to include(external_member_profile)
    end
  end

  describe '#show' do
    it 'finds business profile and renders show' do
      get :show, params: { id: business_profile.id }, format: :json
      expect(controller.instance_variable_get(:@business_profile)).to eq(business_profile)
      expect(response).to have_http_status(:ok)
    end

    it RAISES_ERROR_WHEN_BUSINESS_PROFILE_NOT_FOUND do
      get :show, params: { id: 999_999 }, format: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe '#create' do
    context 'with valid params' do
      it 'creates business profile successfully' do
        post :create, params: valid_params, format: :json
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@business_profile)).to be_persisted
      end
    end

    context 'with invalid params' do
      it 'returns error when creation fails' do
        allow_any_instance_of(BusinessProfile).to receive(:save).and_return(false)
        allow_any_instance_of(BusinessProfile).to receive_message_chain(:errors,
                                                                        :full_messages).and_return(['Email is invalid'])

        post :create, params: valid_params, format: :json
        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq(['Email is invalid'])
      end
    end
  end

  describe '#update' do
    let(:update_params) do
      {
        id: business_profile.id,
        business_profile: {
          email: 'updated@example.com'
        }
      }
    end

    context 'with valid params' do
      it 'updates business profile successfully' do
        put :update, params: update_params, format: :json
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@business_profile)).to eq(business_profile)
      end
    end

    context 'with invalid params' do
      it 'returns error when update fails' do
        invalid_params = { id: business_profile.id, business_profile: { email: '' } }
        put :update, params: invalid_params, format: :json
        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to be_present
      end
    end

    it RAISES_ERROR_WHEN_BUSINESS_PROFILE_NOT_FOUND do
      put :update, params: { id: 999_999, business_profile: { email: TEST_EMAIL } }, format: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe '#destroy' do
    it 'destroys business profile successfully' do
      expect_any_instance_of(BusinessProfile).to receive(:destroy)
      delete :destroy, params: { id: business_profile.id }, format: :json
      expect(response).to have_http_status(:no_content)
    end

    it RAISES_ERROR_WHEN_BUSINESS_PROFILE_NOT_FOUND do
      delete :destroy, params: { id: 999_999 }, format: :json
      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'private methods' do
    describe '#business_profile_params' do
      it 'permits allowed parameters' do
        controller.params = ActionController::Parameters.new({
                                                               business_profile: {
                                                                 email: TEST_EMAIL,

                                                                 unauthorized_param: 'should_be_filtered'
                                                               }
                                                             })

        params = controller.send(:business_profile_params)
        expect(params.keys).to include('email')
        expect(params.keys).not_to include('unauthorized_param')
      end
    end
  end
end
