require 'rails_helper'

RSpec.describe InternalPayeeEngagementsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:internal_payee_engagement) { create(:internal_payee_engagement, payee: payee) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive_messages(authorize: true, verify_authorized: true, verify_policy_scoped: true)
  end

  describe '#show' do
    context 'when engagement exists' do
      it 'returns the engagement' do
        get :show, params: { payee_id: payee.id, id: internal_payee_engagement.id }
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@internal_payee_engagement)).to eq(internal_payee_engagement)
      end

      it 'authorizes payee show' do
        expect(controller).to receive(:authorize).with(payee, :show?).and_return(true)
        get :show, params: { payee_id: payee.id, id: internal_payee_engagement.id }
      end
    end

    context 'when payee not found' do
      it RETURNS_NOT_FOUND_ERROR do
        get :show, params: { payee_id: 999_999, id: internal_payee_engagement.id }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body['message']).to eq(PAYEE_NOT_FOUND)
      end
    end

    context 'when engagement not found' do
      it RETURNS_NOT_FOUND_ERROR do
        get :show, params: { payee_id: payee.id, id: 999_999 }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body['message']).to eq(INTERNAL_PAYEE_ENG_NOT_FOUND)
      end
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        payee_id: payee.id,
        internal_payee_engagement: {
          benefits: { health_insurance: true, dental: false }
        }
      }
    end

    context 'when payee has no existing engagement' do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it 'creates engagement successfully' do
        post :create, params: {
          payee_id: payee_without_engagement.id,
          internal_payee_engagement: { benefits: { health_insurance: true } }
        }
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@internal_payee_engagement)).to be_persisted
        expect(controller.instance_variable_get(:@internal_payee_engagement).payee).to eq(payee_without_engagement)
      end

      it 'authorizes payee update' do
        expect(controller).to receive(:authorize).with(payee_without_engagement, :update?).and_return(true)
        post :create, params: {
          payee_id: payee_without_engagement.id,
          internal_payee_engagement: { benefits: { health_insurance: true } }
        }
      end

      it 'sets payee on engagement' do
        post :create, params: {
          payee_id: payee_without_engagement.id,
          internal_payee_engagement: { benefits: { health_insurance: true } }
        }
        expect(controller.instance_variable_get(:@internal_payee_engagement).payee).to eq(payee_without_engagement)
      end
    end

    context 'when payee already has engagement' do
      before { internal_payee_engagement }

      it 'returns error for duplicate engagement' do
        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['message']).to eq('Internal payee engagement already exists for this payee')
      end

      it 'returns early without creating new engagement' do
        expect(InternalPayeeEngagement).not_to receive(:new)
        post :create, params: valid_params
      end
    end

    context 'with invalid params' do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it 'returns error when creation fails' do
        engagement_double = InternalPayeeEngagement.new(payee: payee_without_engagement)
        allow(InternalPayeeEngagement).to receive(:new).and_return(engagement_double)
        allow(engagement_double).to receive(:save).and_return(false)
        allow(engagement_double).to receive_message_chain(:errors, :full_messages).and_return(['Creation failed'])

        post :create, params: {
          payee_id: payee.id,
          internal_payee_engagement: { benefits: nil }
        }
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body[MESSAGE]).to eq('Failed to create internal payee engagement')
        expect(response.parsed_body[ERRORS]).to eq([CREATION_FAILED])
      end
    end

    context 'when payee not found' do
      it RETURNS_NOT_FOUND_ERROR do
        post :create, params: { payee_id: 999_999, internal_payee_engagement: { benefits: {} } }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body['message']).to eq(PAYEE_NOT_FOUND)
      end
    end
  end

  describe '#update' do
    let(:valid_update_params) do
      {
        payee_id: payee.id,
        id: internal_payee_engagement.id,
        internal_payee_engagement: {
          benefits: { health_insurance: false, dental: true }
        }
      }
    end

    context WITH_VALID_PARAMS do
      it 'updates engagement successfully' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@internal_payee_engagement)).to eq(internal_payee_engagement)
      end

      it 'authorizes payee update' do
        expect(controller).to receive(:authorize).with(payee, :update?).and_return(true)
        put :update, params: valid_update_params
      end
    end

    context WITH_INVALID_PARAMS do
      it RETURNS_ERROR_WHEN_UPDATE_FAILS do
        engagement = internal_payee_engagement
        allow(controller).to receive(:set_internal_payee_engagement) do
          controller.instance_variable_set(:@internal_payee_engagement, engagement)
        end
        allow(engagement).to receive(:update).and_return(false)
        allow(engagement).to receive_message_chain(:errors, :full_messages).and_return(['Update failed'])

        put :update, params: valid_update_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body[MESSAGE]).to eq('Failed to update internal payee engagement')
        expect(response.parsed_body[ERRORS]).to eq([UPDATE_FAILED])
      end
    end

    context 'when engagement does not belong to payee' do
      let(:other_payee) { create(:payee, :employee, payable: company_member) }
      let(:other_engagement) { create(:internal_payee_engagement, payee: other_payee) }

      it RETURNS_NOT_FOUND_ERROR do
        put :update, params: {
          payee_id: payee.id,
          id: other_engagement.id,
          internal_payee_engagement: { benefits: {} }
        }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body[MESSAGE]).to eq(INTERNAL_PAYEE_ENG_NOT_FOUND)
      end
    end

    context 'when engagement not found' do
      it RETURNS_NOT_FOUND_ERROR do
        put :update, params: {
          payee_id: payee.id,
          id: 999_999,
          internal_payee_engagement: { benefits: {} }
        }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body[MESSAGE]).to eq(INTERNAL_PAYEE_ENG_NOT_FOUND)
      end
    end
  end

  describe 'private methods' do
    describe '#set_payee' do
      it 'sets the payee from params' do
        get :show, params: { payee_id: payee.id, id: internal_payee_engagement.id }
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
      end

      it 'returns not found when payee not found' do
        get :show, params: { payee_id: 999_999, id: internal_payee_engagement.id }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body['message']).to eq(PAYEE_NOT_FOUND)
      end
    end

    describe '#set_internal_payee_engagement' do
      it 'sets the engagement and validates ownership' do
        get :show, params: { payee_id: payee.id, id: internal_payee_engagement.id }
        expect(controller.instance_variable_get(:@internal_payee_engagement)).to eq(internal_payee_engagement)
      end

      it 'validates engagement belongs to payee' do
        other_payee = create(:payee, :employee, payable: company_member)
        other_engagement = create(:internal_payee_engagement, payee: other_payee)

        put :update, params: {
          payee_id: payee.id,
          id: other_engagement.id,
          internal_payee_engagement: { benefits: {} }
        }
        expect(response).to have_http_status(:not_found)
      end
    end

    describe '#internal_payee_engagement_params' do
      it 'permits benefits parameter' do
        params = ActionController::Parameters.new({
                                                    internal_payee_engagement: {
                                                      benefits: { health: true },
                                                      unauthorized_param: UNAUTHORIZED_PARAM
                                                    }
                                                  })

        controller.params = params
        permitted = controller.send(:internal_payee_engagement_params)

        expect(permitted.keys).to include('benefits')
        expect(permitted.keys).not_to include('unauthorized_param')
      end

      it 'handles empty benefits hash' do
        params = ActionController::Parameters.new({
                                                    internal_payee_engagement: {
                                                      benefits: {}
                                                    }
                                                  })

        controller.params = params
        permitted = controller.send(:internal_payee_engagement_params)

        expect(permitted['benefits'].to_h).to eq({})
      end
    end
  end
end
