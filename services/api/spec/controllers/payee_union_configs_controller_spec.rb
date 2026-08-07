require 'rails_helper'

RSpec.describe PayeeUnionConfigsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:internal_payee_engagement) { create(:internal_payee_engagement, payee: payee) }
  let(:union) { create(:union) }
  let(:payee_union_config) do
    create(:payee_union_config, internal_payee_engagement: internal_payee_engagement, union_association: union)
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:authorize).and_return(true)
    allow(controller).to receive(:verify_authorized)
  end

  describe '#show' do
    context 'when union config exists' do
      before { payee_union_config }

      it 'returns the union config' do
        get :show, params: { payee_id: payee.id, id: payee_union_config.id }
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@payee_union_config)).to eq(payee_union_config)
        expect(controller.instance_variable_get(:@message)).to eq('Payee union configuration retrieved successfully')
      end
    end

    context WHEN_PAYEE_HAS_NO_ENGAGEMENT do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it RETURNS_NOT_FOUND do
        get :show, params: { payee_id: payee_without_engagement.id, id: 1 }
        expect(response).to have_http_status(:not_found)
      end
    end

    context 'when payee not found' do
      it 'returns not found status' do
        get :show, params: { payee_id: 999_999, id: 1 }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#create' do
    let(:job_title) { create(:access_role, name: 'Developer') }
    let(:valid_params) do
      {
        payee_id: payee.id,
        payee_union_config: {
          union_association_id: union.id,
          is_union_member: true,
          department: "#{union.code} Engineering",
          role: 'Developer',
          job_title_id: job_title.id
        }
      }
    end

    before { internal_payee_engagement }

    context WITH_VALID_PARAMS do
      it 'creates union config successfully' do
        post :create, params: valid_params
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@payee_union_config)).to be_persisted
        expect(controller.instance_variable_get(:@payee_union_config).internal_payee_engagement).to eq(internal_payee_engagement)
        expect(controller.instance_variable_get(:@message)).to eq('Payee union configuration created successfully')
      end

      it 'sets internal_payee_engagement on union config' do
        post :create, params: valid_params
        expect(controller.instance_variable_get(:@payee_union_config).internal_payee_engagement).to eq(internal_payee_engagement)
      end
    end

    context WITH_INVALID_PARAMS do
      it 'returns error when creation fails' do
        allow_any_instance_of(PayeeUnionConfig).to receive(:save).and_return(false)
        allow_any_instance_of(PayeeUnionConfig).to receive_message_chain(:errors,
                                                                         :full_messages).and_return(['Creation failed'])

        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body[STATUS]).to eq(ERROR)
        expect(response.parsed_body[MESSAGE]).to eq([CREATION_FAILED])
      end
    end

    context WHEN_PAYEE_HAS_NO_ENGAGEMENT do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it RETURNS_NOT_FOUND do
        post :create,
             params: { payee_id: payee_without_engagement.id, payee_union_config: valid_params[:payee_union_config] }
        expect(response).to have_http_status(:not_found)
      end
    end

    context 'when payee not found' do
      it 'returns not found status' do
        post :create, params: { payee_id: 999_999, payee_union_config: valid_params[:payee_union_config] }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#update' do
    let(:valid_update_params) do
      {
        payee_id: payee.id,
        id: payee_union_config.id,
        payee_union_config: {
          department: "#{union.code} Updated Department",
          role: 'Senior Developer'
        }
      }
    end

    before { payee_union_config }

    context WITH_VALID_PARAMS do
      it 'updates union config successfully' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@payee_union_config)).to eq(payee_union_config)
        expect(controller.instance_variable_get(:@message)).to eq('Payee union configuration updated successfully')
      end
    end

    context WITH_INVALID_PARAMS do
      it RETURNS_ERROR_WHEN_UPDATE_FAILS do
        allow_any_instance_of(PayeeUnionConfig).to receive(:update).and_return(false)
        allow_any_instance_of(PayeeUnionConfig).to receive_message_chain(:errors,
                                                                         :full_messages).and_return(['Update failed'])

        put :update, params: valid_update_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body[STATUS]).to eq(ERROR)
        expect(response.parsed_body[MESSAGE]).to eq([UPDATE_FAILED])
      end
    end

    context WHEN_PAYEE_HAS_NO_ENGAGEMENT do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it RETURNS_NOT_FOUND do
        put :update, params: { payee_id: payee_without_engagement.id, id: 1, payee_union_config: {} }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#destroy' do
    before { payee_union_config }

    it 'discards the union config' do
      expect_any_instance_of(PayeeUnionConfig).to receive(:discard)
      delete :destroy, params: { payee_id: payee.id, id: payee_union_config.id }
      expect(response).to have_http_status(:no_content)
    end

    context WHEN_PAYEE_HAS_NO_ENGAGEMENT do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it RETURNS_NOT_FOUND do
        delete :destroy, params: { payee_id: payee_without_engagement.id, id: 1 }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'private methods' do
    describe '#set_payee' do
      it 'sets the payee from params' do
        get :show, params: { payee_id: payee.id, id: payee_union_config.id }
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
      end

      it 'returns not found when payee not found' do
        get :show, params: { payee_id: 999_999, id: 1 }
        expect(response).to have_http_status(:not_found)
      end
    end

    describe '#set_internal_payee_engagement' do
      before { internal_payee_engagement }

      it 'sets the engagement from payee' do
        get :show, params: { payee_id: payee.id, id: payee_union_config.id }
        expect(controller.instance_variable_get(:@internal_payee_engagement)).to eq(internal_payee_engagement)
      end

      context WHEN_PAYEE_HAS_NO_ENGAGEMENT do
        let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

        it 'returns not found when engagement is missing' do
          get :show, params: { payee_id: payee_without_engagement.id, id: 1 }
          expect(response).to have_http_status(:not_found)
        end

        it 'returns early without setting engagement' do
          get :show, params: { payee_id: payee_without_engagement.id, id: 1 }
          expect(controller.instance_variable_get(:@internal_payee_engagement)).to be_nil
        end
      end
    end

    describe '#set_payee_union_config' do
      before { payee_union_config }

      it 'sets the union config from engagement' do
        get :show, params: { payee_id: payee.id, id: payee_union_config.id }
        expect(controller.instance_variable_get(:@payee_union_config)).to eq(payee_union_config)
      end

      it 'gets union config from engagement association' do
        get :show, params: { payee_id: payee.id, id: payee_union_config.id }
        expect(response).to have_http_status(:ok)
      end
    end

    describe '#payee_union_config_params' do
      it 'permits allowed parameters' do
        params = ActionController::Parameters.new({
                                                    payee_union_config: {
                                                      union_id: 1,
                                                      is_union_member: true,
                                                      department: 'Engineering',
                                                      role: 'Developer',
                                                      job_title_id: 1,
                                                      unauthorized_param: UNAUTHORIZED_PARAM
                                                    }
                                                  })

        controller.params = params
        permitted = controller.send(:payee_union_config_params)

        expect(permitted.keys).to include('union_id', 'is_union_member', 'department', 'role', 'job_title_id')
        expect(permitted.keys).not_to include('unauthorized_param')
      end

      it 'handles nil values' do
        params = ActionController::Parameters.new({
                                                    payee_union_config: {
                                                      union_id: nil,
                                                      is_union_member: false,
                                                      department: nil,
                                                      role: nil,
                                                      job_title_id: nil
                                                    }
                                                  })

        controller.params = params
        permitted = controller.send(:payee_union_config_params)

        expect(permitted['union_id']).to be_nil
        expect(permitted['is_union_member']).to be false
      end
    end
  end
end
