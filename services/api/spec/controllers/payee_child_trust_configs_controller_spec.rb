require 'rails_helper'

RSpec.describe PayeeChildTrustConfigsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:internal_payee_engagement) { create(:internal_payee_engagement, payee: payee) }
  let(:payee_child_trust_config) do
    create(:payee_child_trust_config, internal_payee_engagement: internal_payee_engagement)
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:policy_scope).and_return([])
    allow(controller).to receive(:verify_policy_scoped)
  end

  describe '#index' do
    context 'when payee has engagement and trust config' do
      before { payee_child_trust_config }

      it 'returns the trust config' do
        get :index, params: { payee_id: payee.id }
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
        expect(controller.instance_variable_get(:@payee_child_trust_config)).to eq(payee_child_trust_config)
      end
    end

    context 'when payee has no engagement' do
      let(:payee_without_engagement) { create(:payee, :employee) }

      it 'returns not found for invalid payee' do
        allow(controller).to receive(:authorize).and_return(true)
        allow(controller).to receive(:verify_authorized)
        get :index, params: { payee_id: payee_without_engagement.id }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body['message']).to eq('Payee not found')
      end
    end
  end

  describe '#show' do
    before { payee_child_trust_config }

    it 'returns the trust config' do
      get :show, params: { payee_id: payee.id, id: payee_child_trust_config.id }
      expect(response).to have_http_status(:ok)
      expect(controller.instance_variable_get(:@payee_child_trust_config)).to eq(payee_child_trust_config)
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        payee_id: payee.id,
        payee_child_trust_config: {
          trust_percentage: 25.0,
          trust_name: 'Child Trust Fund',
          beneficiary_name: 'John Doe Jr',
          effective_date: Date.current,
          termination_date: Date.current + 1.year
        }
      }
    end

    let(:params_with_payment_config) do
      valid_params.deep_merge({
                                payee_child_trust_config: {
                                  payment_config: {
                                    payment_method: 'direct_deposit',
                                    bank_name: TEST_BANK,
                                    routing_number: '123456789',
                                    bank_account_number: '987654321',
                                    account_holder_name: 'Trust Account'
                                  }
                                }
                              })
    end

    before { internal_payee_engagement }

    context WITH_VALID_PARAMS do
      it 'creates trust config successfully' do
        post :create, params: valid_params
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@payee_child_trust_config)).to be_persisted
        expect(controller.instance_variable_get(:@payee_child_trust_config).internal_payee_engagement).to eq(internal_payee_engagement)
      end
    end

    context WITH_PAYMENT_CONFIG do
      it 'creates trust config with payment config' do
        expect(controller).to receive(:upsert_payment_config).with(kind_of(PayeeChildTrustConfig))
        post :create, params: params_with_payment_config
        expect(response).to have_http_status(:created)
      end
    end

    context WITH_INVALID_PARAMS do
      it 'returns error when creation fails' do
        allow_any_instance_of(PayeeChildTrustConfig).to receive(:save).and_return(false)
        allow_any_instance_of(PayeeChildTrustConfig).to receive_message_chain(:errors,
                                                                              :full_messages).and_return(['Creation failed'])

        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body[MESSAGE]).to eq('Failed to create child trust config')
      end
    end
  end

  describe '#update' do
    let(:valid_update_params) do
      {
        payee_id: payee.id,
        id: payee_child_trust_config.id,
        payee_child_trust_config: {
          trust_percentage: 30.0,
          beneficiary_name: 'Updated Beneficiary'
        }
      }
    end

    let(:update_params_with_payment_config) do
      valid_update_params.deep_merge({
                                       payee_child_trust_config: {
                                         payment_config: {
                                           payment_method: 'check',
                                           mailing_address: {
                                             address_type: 'mailing',
                                             address_line_1: TEST_ADDRESS,
                                             city: TEST_CITY,
                                             state: 'CA',
                                             zip_code: '12345',
                                             country: 'US'
                                           }
                                         }
                                       }
                                     })
    end

    before { payee_child_trust_config }

    context 'with valid params' do
      it 'updates trust config successfully' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@payee_child_trust_config)).to eq(payee_child_trust_config)
      end
    end

    context WITH_PAYMENT_CONFIG do
      it 'updates trust config with payment config' do
        # The controller extracts payment_config from nested params
        params_with_extracted_payment_config = {
          payee_id: payee.id,
          id: payee_child_trust_config.id,
          payment_config: {
            payment_method: 'check',
            mailing_address: {
              address_type: 'mailing',
              address_line_1: TEST_ADDRESS,
              city: TEST_CITY,
              state: 'CA',
              zip_code: '12345',
              country: 'US'
            }
          }
        }
        expect(controller).to receive(:upsert_payment_config).with(payee_child_trust_config)
        put :update, params: params_with_extracted_payment_config
        expect(response).to have_http_status(:ok)
      end
    end

    context 'with invalid params' do
      it 'returns error when update fails' do
        allow_any_instance_of(PayeeChildTrustConfig).to receive(:update).and_return(false)
        allow_any_instance_of(PayeeChildTrustConfig).to receive_message_chain(:errors,
                                                                              :full_messages).and_return(['Update failed'])

        put :update, params: valid_update_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body[MESSAGE]).to eq('Failed to update child trust config')
      end
    end
  end

  describe '#destroy' do
    before { payee_child_trust_config }

    it 'destroys the trust config' do
      expect_any_instance_of(PayeeChildTrustConfig).to receive(:destroy)
      delete :destroy, params: { payee_id: payee.id, id: payee_child_trust_config.id }
      expect(response).to have_http_status(:no_content)
    end
  end

  describe '#update_payment_config' do
    let(:payment_config_params) do
      {
        payee_id: payee.id,
        id: payee_child_trust_config.id,
        payment_config: {
          payment_method: 'direct_deposit',
          bank_name: 'Updated Bank',
          routing_number: '111111111',
          bank_account_number: '222222222',
          account_holder_name: 'Updated Account'
        }
      }
    end

    before { payee_child_trust_config }

    context 'with valid payment config' do
      it 'updates payment config successfully' do
        expect(controller).to receive(:upsert_payment_config).with(payee_child_trust_config)
        put :update_payment_config, params: payment_config_params
        expect(response).to have_http_status(:ok)
      end
    end

    context 'with nested payment config' do
      let(:nested_payment_config_params) do
        {
          payee_id: payee.id,
          id: payee_child_trust_config.id,
          payee_child_trust_config: {
            payment_config: {
              payment_method: 'direct_deposit',
              bank_name: 'Nested Bank',
              routing_number: '333333333',
              bank_account_number: '444444444',
              account_holder_name: 'Nested Account'
            }
          }
        }
      end

      it 'extracts payment config from nested params' do
        expect(controller).to receive(:upsert_payment_config).with(payee_child_trust_config)
        put :update_payment_config, params: nested_payment_config_params
        expect(response).to have_http_status(:ok)
      end
    end

    context 'without payment config' do
      it 'returns error when no payment config provided' do
        put :update_payment_config, params: { payee_id: payee.id, id: payee_child_trust_config.id }
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body[MESSAGE]).to eq('No payment config provided')
      end
    end
  end

  describe 'private methods' do
    describe '#set_payee_child_trust_config' do
      before { payee_child_trust_config }

      it 'sets the trust config and validates ownership' do
        get :show, params: { payee_id: payee.id, id: payee_child_trust_config.id }
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
        expect(controller.instance_variable_get(:@payee_child_trust_config)).to eq(payee_child_trust_config)
      end

      context 'when trust config does not belong to payee' do
        let(:other_payee) { create(:payee, :employee, payable: company_member) }
        let(:other_engagement) { create(:internal_payee_engagement, payee: other_payee) }
        let(:other_trust_config) { create(:payee_child_trust_config, internal_payee_engagement: other_engagement) }

        it 'returns not found error' do
          get :show, params: { payee_id: payee.id, id: other_trust_config.id }
          expect(response).to have_http_status(:not_found)
          expect(response.parsed_body['message']).to eq('Child trust config not found')
        end
      end
    end

    describe '#payee_child_trust_config_params' do
      it 'permits allowed parameters' do
        params = ActionController::Parameters.new({
                                                    payee_child_trust_config: {
                                                      trust_percentage: 25.0,
                                                      trust_name: 'Trust',
                                                      beneficiary_name: 'Beneficiary',
                                                      effective_date: Date.current,
                                                      termination_date: Date.current + 1.year,
                                                      unauthorized_param: UNAUTHORIZED_PARAM
                                                    }
                                                  })

        controller.params = params
        permitted = controller.send(:payee_child_trust_config_params)

        expect(permitted.keys).to include('trust_percentage', 'trust_name', 'beneficiary_name', 'effective_date',
                                          'termination_date')
        expect(permitted.keys).not_to include('unauthorized_param')
      end
    end

    describe '#upsert_payment_config' do
      let(:child_trust) { payee_child_trust_config }

      context 'with mailing address' do
        let(:check_payment_config) do
          {
            payment_method: 'check',
            mailing_address: {
              address_type: 'primary',
              address_line_1: TEST_ADDRESS,
              city: TEST_CITY,
              state: TEST_STATE,
              zip_code: TEST_ZIP,
              country: TEST_COUNTRY
            }
          }
        end

        it 'creates payment config with mailing address' do
          controller.params = ActionController::Parameters.new({ payment_config: check_payment_config })

          expect(child_trust).to receive(:payment_config).and_return(nil)
          expect(child_trust).to receive(:build_payment_config).and_call_original
          expect_any_instance_of(Address).to receive(:save!).and_call_original

          controller.send(:upsert_payment_config, child_trust)
        end
      end
    end

    describe '#build_payment_attrs' do
      context 'for direct deposit' do
        let(:direct_deposit_config) do
          {
            payment_method: 'direct_deposit',
            bank_name: TEST_BANK,
            routing_number: '123456789',
            bank_account_number: '987654321',
            account_holder_name: 'Account Holder'
          }
        end

        it 'builds direct deposit attributes' do
          attrs = controller.send(:build_payment_attrs, direct_deposit_config)
          expect(attrs[:payment_method]).to eq('direct_deposit')
          expect(attrs[:bank_name]).to eq(TEST_BANK)
          expect(attrs[:mailing_address]).to be_nil
        end
      end

      context 'for check payment' do
        let(:check_config) do
          {
            payment_method: 'check',
            mailing_address: {
              address_type: 'mailing',
              address_line_1: TEST_ADDRESS,
              city: TEST_CITY,
              state: 'CA',
              zip_code: '12345',
              country: 'US'
            }
          }
        end

        it 'builds check payment attributes' do
          # Convert to ActionController::Parameters to simulate real request
          params_config = ActionController::Parameters.new(check_config)
          attrs = controller.send(:build_payment_attrs, params_config)
          expect(attrs[:payment_method]).to eq('check')
          expect(attrs[:mailing_address_attrs]).to be_present
          expect(attrs[:bank_name]).to be_nil
        end
      end
    end
  end
end
