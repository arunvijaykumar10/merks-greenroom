require 'rails_helper'

RSpec.describe BankConfigsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:employee_role) { create(:access_role, role_type: 'employee') }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:bank_config) { create(:bank_config, company: company) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
  end

  describe '#show' do
    it 'shows existing bank config' do
      get :show, params: { company_id: company.id }
      expect(response).to have_http_status(:ok)
    end

    it 'builds new bank config when none exists' do
      company.bank_config&.destroy
      get :show, params: { company_id: company.id }
      expect(response).to have_http_status(:ok)
    end

    it 'authorizes bank config' do
      expect(controller).to receive(:authorize).and_call_original
      get :show, params: { company_id: company.id }
    end

    context WHEN_UNAUTHORIZED do
      before { allow(Current).to receive(:user_profile).and_return(create(:user_profile)) }

      it DENIES_ACCESS do
        get :show, params: { company_id: company.id }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        company_id: company.id,
        bank_config: {
          bank_name: TEST_BANK,
          account_number: '123456789',
          routing_number_ach: '021000021',
          routing_number_wire: '021000021',
          account_type: 'checking',
          active: true,
          authorized: true
        }
      }
    end

    it 'creates new bank config' do
      company.bank_config&.destroy
      post :create, params: valid_params
      expect(response).to have_http_status(:ok)
    end

    it 'updates existing bank config' do
      post :create, params: valid_params
      expect(response).to have_http_status(:ok)
    end

    it 'sets success message for new record' do
      company.bank_config&.destroy
      post :create, params: valid_params
      expect(controller.instance_variable_get(:@message)).to eq(BANK_CONFIG_SUCCESS_MESSAGE)
    end

    it 'sets success message for existing record' do
      # Ensure bank_config exists first
      bank_config
      post :create, params: valid_params
      expect(controller.instance_variable_get(:@message)).to eq(BANK_CONFIG_SUCCESS_MESSAGE)
    end

    it 'handles validation errors' do
      allow_any_instance_of(BankConfig).to receive(:update).and_return(false)
      allow_any_instance_of(BankConfig).to receive(:errors).and_return(double(full_messages: ['Bank name is required']))

      post :create, params: valid_params
      expect(response).to have_http_status(:unprocessable_content)
      json_response = response.parsed_body
      expect(json_response['status']).to eq('error')
      expect(json_response['message']).to eq(['Bank name is required'])
    end

    it 'authorizes bank config' do
      expect(controller).to receive(:authorize).and_call_original
      post :create, params: valid_params
    end

    context WHEN_UNAUTHORIZED do
      before { allow(Current).to receive(:user_profile).and_return(create(:user_profile)) }

      it DENIES_ACCESS do
        post :create, params: valid_params
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#update' do
    let(:valid_params) do
      {
        company_id: company.id,
        bank_config: {
          bank_name: 'Updated Bank',
          account_number: '123456789',
          routing_number_ach: '021000021',
          routing_number_wire: '021000021',
          account_type: 'checking',
          active: true,
          authorized: true
        }
      }
    end

    it 'updates bank config' do
      patch :update, params: valid_params
      expect(response).to have_http_status(:ok)
    end

    it 'verifies bank config update with mock' do
      allow(controller).to receive(:set_company).and_return(nil)
      controller.instance_variable_set(:@company, company)
      allow(company).to receive(:bank_config).and_return(bank_config)
      allow(bank_config).to receive(:update).and_return(true)
      patch :update, params: valid_params
      expect(response).to have_http_status(:ok)
      expect(bank_config).to have_received(:update)
    end

    it 'calls upsert method' do
      expect(controller).to receive(:upsert).and_call_original
      patch :update, params: valid_params
    end

    context WHEN_UNAUTHORIZED do
      before { allow(Current).to receive(:user_profile).and_return(create(:user_profile)) }

      it DENIES_ACCESS do
        patch :update, params: valid_params
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#destroy' do
    it 'destroys bank config' do
      bank_config # ensure bank_config exists
      delete :destroy, params: { company_id: company.id }
      expect(response).to have_http_status(:no_content)
    end

    it 'authorizes bank config before destroying' do
      bank_config # ensure bank_config exists
      expect(controller).to receive(:authorize).and_call_original
      delete :destroy, params: { company_id: company.id }
    end

    it 'calls discard on bank_config for soft deletion' do
      bank_config # ensure bank_config exists
      expect_any_instance_of(BankConfig).to receive(:discard).and_call_original
      delete :destroy, params: { company_id: company.id }
    end

    it 'handles nil bank config' do
      company.bank_config&.destroy
      allow(controller).to receive(:verify_authorized)
      delete :destroy, params: { company_id: company.id }
      expect(response).to have_http_status(:not_found)
    end

    context WHEN_UNAUTHORIZED do
      before { allow(Current).to receive(:user_profile).and_return(create(:user_profile)) }

      it DENIES_ACCESS do
        bank_config # ensure bank_config exists
        allow(controller).to receive(:verify_authorized)
        delete :destroy, params: { company_id: company.id }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'private methods' do
    describe '#set_company' do
      it 'sets @company from params' do
        controller.params = ActionController::Parameters.new(company_id: company.id)
        controller.send(:set_company)
        expect(controller.instance_variable_get(:@company)).to eq(company)
      end

      it 'renders not found for invalid company id' do
        controller.params = ActionController::Parameters.new(company_id: 999_999)
        allow(controller).to receive(:render)
        controller.send(:set_company)
        expect(controller).to have_received(:render).with(json: { status: 'error', message: 'Company not found' },
                                                          status: :not_found)
      end
    end

    describe '#set_bank_config' do
      it 'sets @bank_config from company' do
        controller.instance_variable_set(:@company, company)
        controller.send(:set_bank_config)
        expect(controller.instance_variable_get(:@bank_config)).to eq(company.bank_config)
      end

      it 'handles company with no bank_config' do
        company.bank_config&.destroy
        controller.instance_variable_set(:@company, company)
        controller.send(:set_bank_config)
        expect(controller.instance_variable_get(:@bank_config)).to be_nil
      end
    end

    describe '#bank_config_params' do
      it 'permits allowed parameters' do
        controller.params = ActionController::Parameters.new({
                                                               bank_config: {
                                                                 bank_name: TEST_BANK,
                                                                 account_number: '123456789',
                                                                 routing_number_ach: '987654321',
                                                                 routing_number_wire: '111222333',
                                                                 account_type: 'checking',
                                                                 active: true,
                                                                 authorized: true,
                                                                 extra_param: 'not_allowed'
                                                               }
                                                             })

        permitted = controller.send(:bank_config_params)
        expect(permitted.keys).to match_array(%w[bank_name account_number routing_number_ach routing_number_wire
                                                 account_type active authorized])
        expect(permitted[:extra_param]).to be_nil
      end

      it 'raises error when bank_config param is missing' do
        controller.params = ActionController::Parameters.new({})
        expect { controller.send(:bank_config_params) }.to raise_error(ActionController::ParameterMissing)
      end
    end
  end

  describe 'upsert method behavior' do
    let(:valid_params) do
      {
        company_id: company.id,
        bank_config: { bank_name: TEST_BANK }
      }
    end

    it 'finds company by id through policy scope' do
      expect(controller).to receive(:policy_scope).with(Company).and_call_original
      post :create, params: valid_params
    end

    it 'uses existing bank_config when present' do
      expect(company).not_to receive(:build_bank_config)
      post :create, params: valid_params
    end

    it 'builds new bank_config when none exists' do
      company.bank_config&.destroy
      company.reload
      post :create, params: {
        company_id: company.id,
        bank_config: {
          bank_name: 'Test Bank',
          account_number: '123456789',
          routing_number_ach: '021000021',
          routing_number_wire: '021000021',
          account_type: 'checking',
          active: true,
          authorized: true
        }
      }
      expect(response).to have_http_status(:ok)
    end

    it 'updates bank_config with permitted params' do
      expect_any_instance_of(BankConfig).to receive(:update).with(hash_including('bank_name' => TEST_BANK)).and_call_original
      post :create, params: valid_params
    end
  end

  describe 'authorization scenarios' do
    context 'with employee role' do
      let(:employee_user) { create(:user_profile, active: true) }

      before do
        allow(Current).to receive(:user_profile).and_return(employee_user)
        create(:company_member, profile: employee_user, company: company, access_role: employee_role)
        allow(controller).to receive(:policy_scope).with(Company).and_return(Company.where(id: company.id))
      end

      it 'denies access to show' do
        allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)
        get :show, params: { company_id: company.id }
        expect(response).to have_http_status(:forbidden)
        expect(controller).to have_received(:authorize)
      end

      it 'denies access to create' do
        allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)
        post :create, params: { company_id: company.id, bank_config: { bank_name: 'Test' } }
        expect(response).to have_http_status(:forbidden)
        expect(controller).to have_received(:authorize)
      end
    end

    context 'with different company' do
      let(:other_company) { create(:company) }

      it 'denies access to other company bank config' do
        get :show, params: { company_id: other_company.id }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'edge cases' do
    it 'handles company without bank_config in show' do
      company.bank_config&.destroy
      get :show, params: { company_id: company.id }
      expect(response).to have_http_status(:ok)
      expect(controller.instance_variable_get(:@bank_config)).to be_a(BankConfig)
      expect(controller.instance_variable_get(:@bank_config)).to be_new_record
    end

    it 'handles update failure with detailed errors' do
      allow_any_instance_of(BankConfig).to receive(:update).and_return(false)
      allow_any_instance_of(BankConfig).to receive(:errors).and_return(double(full_messages: [
                                                                                'Bank name cannot be blank', 'Account number is invalid'
                                                                              ]))

      post :create, params: { company_id: company.id, bank_config: { bank_name: '' } }

      expect(response).to have_http_status(:unprocessable_content)
      json_response = response.parsed_body
      expect(json_response['message']).to include('Bank name cannot be blank')
      expect(json_response['message']).to include('Account number is invalid')
    end

    it 'handles successful update with correct message' do
      bank_config
      post :create,
           params: { company_id: company.id,
                     bank_config: { bank_name: 'Updated Bank', account_number: '123456789', routing_number_ach: '021000021',
                                    routing_number_wire: '021000021', account_type: 'checking', active: true, authorized: true } }
      expect(controller.instance_variable_get(:@message)).to eq(BANK_CONFIG_SUCCESS_MESSAGE)
    end

    it 'handles successful creation with correct message' do
      company.bank_config&.destroy
      post :create,
           params: { company_id: company.id,
                     bank_config: { bank_name: 'New Bank', account_number: '123456789', routing_number_ach: '021000021',
                                    routing_number_wire: '021000021', account_type: 'checking', active: true, authorized: true } }
      expect(controller.instance_variable_get(:@message)).to eq(BANK_CONFIG_SUCCESS_MESSAGE)
    end
  end
end
