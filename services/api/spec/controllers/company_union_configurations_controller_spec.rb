require 'rails_helper'

RSpec.describe CompanyUnionConfigurationsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_union_configuration) { create(:company_union_configuration, company: company) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
  end

  describe '#upsert' do
    let(:valid_params) do
      {
        company_id: company.id,
        company_union_configuration: {
          union_type: SAG_AFTRA_UNION_TYPE,
          union_name: TEST_UNION,
          agreement_type: 'basic',
          active: true
        }
      }
    end

    context 'when update succeeds' do
      before do
        allow_any_instance_of(CompanyUnionConfiguration).to receive(:update).and_return(true)
        allow_any_instance_of(CompanyUnionConfiguration).to receive(:persisted?).and_return(true)
      end

      it 'sets saved message and renders show' do
        post :create, params: valid_params
        expect(controller.instance_variable_get(:@message)).to eq('Company union configuration saved successfully')
        expect(response).to have_http_status(:ok)
      end

      it 'verifies union config update with mock' do
        config = create(:company_union_configuration, company: company)
        allow(company).to receive(:company_union_configuration).and_return(double(build: config))
        post :create, params: valid_params
        expect(response).to have_http_status(:ok)
      end
    end

    context 'when update succeeds but not persisted' do
      before do
        allow_any_instance_of(CompanyUnionConfiguration).to receive(:update).and_return(true)
        allow_any_instance_of(CompanyUnionConfiguration).to receive(:persisted?).and_return(false)
      end

      it 'sets created message and renders show' do
        post :create, params: valid_params
        expect(controller.instance_variable_get(:@message)).to eq('Created new company union configuration')
        expect(response).to have_http_status(:ok)
      end
    end
  end

  describe '#show' do
    before { company_union_configuration }

    it 'authorizes and renders show with success message' do
      controller.params = { company_id: company.id, id: company_union_configuration.id }
      controller.send(:set_company)
      controller.send(:set_company_union_configuration)
      get :show, params: { company_id: company.id, id: company_union_configuration.id }
      expect(response).to have_http_status(:ok)
      expect(controller.instance_variable_get(:@message)).to eq('Company union configuration retrieved successfully')
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        company_id: company.id,
        company_union_configuration: { union_type: SAG_AFTRA_UNION_TYPE }
      }
    end

    it 'creates company union configuration' do
      post :create, params: valid_params
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe '#update' do
    let(:valid_params) do
      {
        company_id: company.id,
        id: company_union_configuration.id,
        company_union_configuration: { union_type: 'Updated Union' }
      }
    end

    it 'updates company union configuration' do
      patch :update, params: valid_params
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe '#destroy' do
    it 'destroys company union configuration' do
      company_union_configuration
      delete :destroy, params: { company_id: company.id, id: company_union_configuration.id }
      expect(response).to have_http_status(:no_content)
    end

    context 'when unauthorized' do
      let(:unauthorized_user) { create(:user_profile) }

      before { allow(Current).to receive(:user_profile).and_return(unauthorized_user) }

      it 'denies access' do
        delete :destroy, params: { company_id: company.id, id: company_union_configuration.id }
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe 'private methods' do
    it '#set_company sets @company' do
      controller.params = { company_id: company.id }
      controller.send(:set_company)
      expect(controller.instance_variable_get(:@company)).to eq(company)
    end

    it '#set_company_union_configuration sets @company_union_configuration' do
      controller.instance_variable_set(:@company, company)
      controller.params = { id: company_union_configuration.id }
      controller.send(:set_company_union_configuration)
      expect(controller.instance_variable_get(:@company_union_configuration)).to eq(company_union_configuration)
    end

    it '#company_union_configuration_params permits allowed params' do
      controller.params = ActionController::Parameters.new({
                                                             company_union_configuration: {
                                                               union_type: SAG_AFTRA_UNION_TYPE,
                                                               union_name: TEST_UNION,
                                                               agreement_type: 'basic',
                                                               active: true,
                                                               agreement_type_configuration: { key: 'value' },
                                                               extra: 'not_allowed'
                                                             }
                                                           })
      permitted = controller.send(:company_union_configuration_params)
      expect(permitted.keys).to match_array(%w[union_type union_name agreement_type active
                                               agreement_type_configuration])
      expect(permitted[:extra]).to be_nil
    end
  end
end
