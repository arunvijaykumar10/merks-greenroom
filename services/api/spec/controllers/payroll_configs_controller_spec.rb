require 'rails_helper'

RSpec.describe PayrollConfigsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let!(:payroll_config) { create(:payroll_config, company: company) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
  end

  describe '#show' do
    context WHEN_AUTHORIZED do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'renders show for existing config' do
        get :show, params: { company_id: company.id }
        expect(response).to have_http_status(:ok)
      end

      it 'renders show for new build config' do
        payroll_config.destroy
        get :show, params: { company_id: company.id }
        expect(response).to have_http_status(:ok)
      end
    end

    context WHEN_UNAUTHORIZED do
      it RAISES_NOT_AUTHORIZED_ERROR do
        allow(controller).to receive(:policy_scope).and_raise(Pundit::NotAuthorizedError)
        get :show, params: { company_id: company.id }
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe '#upsert' do
    let(:valid_params) do
      {
        company_id: company.id,
        payroll_config: {
          frequency: 'weekly',
          period: PERIOD_2025_01,
          start_date: Time.zone.today,
          check_start_number: 1000,
          active: true
        }
      }
    end

    context WHEN_AUTHORIZED do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'calls upsert for create' do
        expect(controller).to receive(:upsert).and_call_original
        post :create, params: valid_params
      end

      it 'calls upsert for update' do
        expect(controller).to receive(:upsert).and_call_original
        patch :update, params: valid_params
      end

      it 'handles update error' do
        allow_any_instance_of(PayrollConfig).to receive(:update).and_return(false)
        allow_any_instance_of(PayrollConfig).to receive(:errors).and_return(
          double(full_messages: ['Error'])
        )

        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['status']).to eq('error')
      end
    end

    context WHEN_UNAUTHORIZED do
      it RAISES_NOT_AUTHORIZED_ERROR do
        allow(controller).to receive(:policy_scope).and_raise(Pundit::NotAuthorizedError)
        post :create, params: valid_params
        expect(response).to have_http_status(:forbidden)
      end
    end

    context 'invalid company ID' do
      it 'returns error for invalid company ID format' do
        post :create, params: { company_id: 'invalid_id', payroll_config: { frequency: 'weekly' } }
        expect(response).to have_http_status(:bad_request)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq('Invalid company ID')
      end
    end
  end

  describe '#destroy' do
    context WHEN_AUTHORIZED do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'destroys the config' do
        delete :destroy, params: { company_id: company.id }
        expect(response).to have_http_status(:no_content)
        expect(payroll_config.reload).to be_discarded
      end
    end

    context WHEN_UNAUTHORIZED do
      it RAISES_NOT_AUTHORIZED_ERROR do
        allow(controller).to receive(:policy_scope).and_raise(Pundit::NotAuthorizedError)
        delete :destroy, params: { company_id: company.id }
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe 'private methods' do
    it '#set_company sets @company' do
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      controller.params = { company_id: company.id }
      controller.send(:set_company)
      expect(controller.instance_variable_get(:@company)).to eq(company)
    end

    it '#set_company raises error for invalid company ID format' do
      controller.params = { company_id: 'invalid_id' }
      expect do
        controller.send(:set_company)
      end.to raise_error(ActionController::BadRequest, 'Invalid company ID')
    end

    it '#set_company raises error when company not found' do
      controller.params = { company_id: 999_999 }
      allow(controller).to receive(:policy_scope).and_return(Company.where(id: 999_999))
      expect do
        controller.send(:set_company)
      end.to raise_error(ActiveRecord::RecordNotFound, 'Company not found')
    end

    it '#set_payroll_config sets @payroll_config' do
      controller.instance_variable_set(:@company, company)
      controller.send(:set_payroll_config)
      expect(controller.instance_variable_get(:@payroll_config)).to eq(payroll_config)
    end

    it '#payroll_config_params permits allowed params' do
      controller.params = ActionController::Parameters.new({
                                                             payroll_config: {
                                                               frequency: 'weekly',
                                                               period: PERIOD_2025_01,
                                                               start_date: Time.zone.today,
                                                               check_start_number: 2000,
                                                               active: true,
                                                               extra: 'not_allowed'
                                                             }
                                                           })
      permitted = controller.send(:payroll_config_params)
      expect(permitted.keys).to match_array(%w[frequency period start_date check_start_number active])
      expect(permitted[:extra]).to be_nil
    end

    it '#payroll_config_params raises error if missing' do
      controller.params = ActionController::Parameters.new({})
      expect do
        controller.send(:payroll_config_params)
      end.to raise_error(ActionController::ParameterMissing)
    end
  end

  describe 'missing coverage scenarios' do
    context 'payroll config edge cases' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'handles company with nil payroll_config in show' do
        payroll_config.destroy

        get :show, params: { company_id: company.id }
        expect(response).to have_http_status(:ok)
      end

      it 'handles persisted vs new record message in upsert' do
        payroll_config.destroy
        valid_params = {
          company_id: company.id,
          payroll_config: {
            frequency: 'monthly',
            period: PERIOD_2025_01,
            start_date: Time.zone.today,
            check_start_number: 1000,
            active: true
          }
        }

        post :create, params: valid_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@message)).to eq('Company payroll configuration saved successfully')
      end

      it 'handles persisted record message in upsert' do
        valid_params = {
          company_id: company.id,
          payroll_config: { frequency: 'weekly' }
        }

        post :create, params: valid_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@message)).to eq('Company payroll configuration saved successfully')
      end

      it 'verifies payroll config update with mock' do
        allow(controller).to receive(:policy_scope).and_return(Company.where(id: company.id))
        allow(company).to receive(:payroll_config).and_return(payroll_config)
        post :create, params: { company_id: company.id, payroll_config: { frequency: 'weekly' } }
        expect(response).to have_http_status(:ok)
      end
    end

    context 'destroy with nil payroll_config' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'handles company with no payroll_config' do
        payroll_config.destroy
        delete :destroy, params: { company_id: company.id }
        expect(response).to have_http_status(:not_found)
      end

      it 'discards payroll_config when it exists' do
        expect_any_instance_of(PayrollConfig).to receive(:discard)
        delete :destroy, params: { company_id: company.id }
        expect(response).to have_http_status(:no_content)
      end
    end

    context 'upsert method coverage' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'finds company in upsert method' do
        valid_params = {
          company_id: company.id,
          payroll_config: { frequency: 'weekly' }
        }

        expect_any_instance_of(ActiveRecord::Relation).to receive(:find).with(company.id.to_s).at_least(:once).and_return(company)
        post :create, params: valid_params
      end

      it 'builds payroll_config when none exists in upsert' do
        payroll_config.destroy
        valid_params = {
          company_id: company.id,
          payroll_config: { frequency: 'weekly' }
        }

        expect_any_instance_of(Company).to receive(:build_payroll_config).and_call_original
        post :create, params: valid_params
      end

      it 'renders error json when update fails in upsert' do
        allow_any_instance_of(PayrollConfig).to receive(:update).and_return(false)
        allow_any_instance_of(PayrollConfig).to receive_message_chain(:errors,
                                                                      :full_messages).and_return(['Frequency is required'])

        valid_params = {
          company_id: company.id,
          payroll_config: { frequency: '' }
        }

        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq(['Frequency is required'])
      end
    end

    context 'show method coverage' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'builds payroll_config when none exists in show' do
        payroll_config.destroy
        expect_any_instance_of(Company).to receive(:build_payroll_config).and_call_original
        get :show, params: { company_id: company.id }
      end
    end

    context 'upsert method comprehensive coverage' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'finds company, authorizes and renders show with ok status' do
        valid_params = {
          company_id: company.id,
          payroll_config: { frequency: 'weekly' }
        }

        post :create, params: valid_params
        expect(response).to have_http_status(:ok)
      end

      it 'renders json error when update fails' do
        allow_any_instance_of(PayrollConfig).to receive(:update).and_return(false)
        allow_any_instance_of(PayrollConfig).to receive_message_chain(:errors, :full_messages).and_return(['Error'])

        valid_params = {
          company_id: company.id,
          payroll_config: { frequency: '' }
        }

        expect(controller).to receive(:render).with(json: { status: 'error', message: ['Error'] },
                                                    status: :unprocessable_content)
        post :create, params: valid_params
      end
    end

    context 'before_action callbacks' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'calls set_company before actions' do
        expect(controller).to receive(:set_company).and_call_original
        get :show, params: { company_id: company.id }
      end

      it 'calls set_payroll_config for show action' do
        expect(controller).to receive(:set_payroll_config).and_call_original
        get :show, params: { company_id: company.id }
      end

      it 'calls set_payroll_config for destroy action' do
        expect(controller).to receive(:set_payroll_config).and_call_original
        delete :destroy, params: { company_id: company.id }
      end
    end
  end
end
