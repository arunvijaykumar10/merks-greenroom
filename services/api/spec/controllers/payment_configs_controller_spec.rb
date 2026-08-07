require 'rails_helper'

RSpec.describe PaymentConfigsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:payment_config) { create(:payment_config, paymentable: payee) }
  let(:address) { create(:address, addressable: payee, address_type: 'primary', active_from: Time.current) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive_messages(authorize: true, verify_authorized: true)
  end

  describe '#show' do
    context 'when payment config exists' do
      before { payment_config }

      it 'returns the payment configuration' do
        get :show, params: { payee_id: payee.id, id: payment_config.id }
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['status']).to eq('success')
        expect(response.parsed_body['data']['payment_config']).to be_present
      end
    end

    context 'when payment config does not exist' do
      it 'returns not found error' do
        get :show, params: { payee_id: payee.id, id: 999 }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body['status']).to eq('error')
        expect(response.parsed_body['message']).to eq('Payment configuration not found for this payee')
      end
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        payee_id: payee.id,
        payment_config: {
          payment_method: 'direct_deposit',
          bank_name: 'Test Bank',
          routing_number: '123456789',
          bank_account_number: '987654321',
          account_holder_name: 'John Doe'
        }
      }
    end

    let(:check_params) do
      {
        payee_id: payee.id,
        payment_config: {
          payment_method: 'check'
        }
      }
    end

    context 'with valid params' do
      it 'creates payment configuration successfully' do
        post :create, params: valid_params
        expect(response).to have_http_status(:created)
        expect(response.parsed_body['status']).to eq('success')
        expect(payee.reload.payment_config).to be_present
      end

      it 'checks and updates onboarded status' do
        allow_any_instance_of(Payee).to receive(:check_and_update_onboarded_status) do |payee_instance|
          payee_instance.update!(onboarded: true)
        end
        post :create, params: valid_params
        expect(payee.reload.onboarded).to be_truthy
      end
    end

    context 'with check payment and mailing address' do
      let(:params_with_address) do
        check_params.deep_merge(
          payment_config: {
            mailing_address: {
              address_type: 'primary',
              address_line_1: '123 Main St',
              city: 'Test City',
              state: 'CA',
              zip_code: '12345',
              country: 'US'
            }
          }
        )
      end

      it 'creates payment config with mailing address' do
        post :create, params: params_with_address
        expect(response).to have_http_status(:created)
        expect(payee.reload.payment_config.mailing_address).to be_present
      end
    end

    context 'when payment config already exists' do
      before { payment_config }

      it 'updates existing config and creates new one' do
        post :create, params: valid_params
        expect(response).to have_http_status(:created)
        expect(response.parsed_body['status']).to eq('success')
        expect(response.parsed_body['message']).to eq('Payment configuration created successfully')
      end
    end

    context 'with invalid params' do
      it 'returns validation errors' do
        allow_any_instance_of(PaymentConfig).to receive(:save).and_return(false)
        allow_any_instance_of(PaymentConfig).to receive_message_chain(:errors,
                                                                      :full_messages).and_return([ERROR_MESSAGE])

        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['message']).to eq('Failed to create payment configuration')
      end
    end
  end

  describe '#update' do
    let(:check_payment_config) { create(:payment_config, :check_payment, paymentable: payee) }
    let(:update_params) do
      {
        payee_id: payee.id,
        id: payment_config.id,
        payment_config: {
          bank_name: 'Updated Bank',
          account_holder_name: 'Updated Name'
        }
      }
    end

    before { payment_config }

    context 'with valid params' do
      it 'updates payment configuration successfully' do
        put :update, params: update_params
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['status']).to eq('success')
        expect(payment_config.reload.bank_name).to eq('Updated Bank')
      end

      it 'checks and updates onboarded status' do
        allow_any_instance_of(Payee).to receive(:onboarding_complete?).and_return(false)
        put :update, params: update_params
        expect(payee.reload.onboarded).to be_falsey
      end
    end

    context 'with mailing address update for check payment' do
      let(:params_with_address_update) do
        {
          payee_id: payee.id,
          id: check_payment_config.id,
          payment_config: {
            mailing_address: {
              address_type: 'primary',
              address_line_1: '456 Updated St',
              city: 'Updated City',
              state: 'NY',
              zip_code: '54321',
              country: 'US'
            }
          }
        }
      end

      it 'creates new mailing address if none exists' do
        # Create a check payment config without mailing address by manually creating one
        check_config_without_address = PaymentConfig.create!(
          paymentable: payee,
          payment_method: 'check'
        )
        params = {
          payee_id: payee.id,
          id: check_config_without_address.id,
          payment_config: {
            mailing_address: {
              address_type: 'primary',
              address_line_1: '456 Updated St',
              city: 'Updated City',
              state: 'NY',
              zip_code: '54321',
              country: 'US'
            }
          }
        }
        expect do
          put :update, params: params
        end.to change(Address, :count).by(1)
        expect(response).to have_http_status(:ok)
        expect(check_config_without_address.reload.mailing_address).to be_present
      end

      it 'updates existing mailing address' do
        check_payment_config # ensure it exists with mailing address
        params = {
          payee_id: payee.id,
          id: check_payment_config.id,
          payment_config: {
            mailing_address: {
              address_line_1: '789 Another St',
              city: 'Another City'
            }
          }
        }
        put :update, params: params
        expect(response).to have_http_status(:ok)
      end
    end

    context 'with invalid params' do
      it 'returns validation errors' do
        allow_any_instance_of(PaymentConfig).to receive(:update).and_return(false)
        allow_any_instance_of(PaymentConfig).to receive_message_chain(:errors,
                                                                      :full_messages).and_return([ERROR_MESSAGE])
        expect_any_instance_of(PaymentConfig).to receive(:update).and_return(false)

        put :update, params: update_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['message']).to eq('Failed to update payment configuration')
        expect(response.parsed_body['errors']).to eq([ERROR_MESSAGE])
      end
    end
  end

  describe '#destroy' do
    let(:check_payment_config) { create(:payment_config, :check_payment, paymentable: payee) }

    before { payment_config }

    it 'deletes payment configuration successfully' do
      delete :destroy, params: { payee_id: payee.id, id: payment_config.id }
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body['status']).to eq('success')
      expect(payee.reload.payment_config).to be_nil
    end

    it 'updates onboarded status to false' do
      delete :destroy, params: { payee_id: payee.id, id: payment_config.id }
      expect(payee.reload.onboarded).to be_falsey
    end

    it 'deletes associated mailing address' do
      check_payment_config # ensure it's created
      initial_address_count = Address.count
      delete :destroy, params: { payee_id: payee.id, id: check_payment_config.id }
      expect(Address.count).to eq(initial_address_count - 1)
    end
  end

  describe 'private methods' do
    describe '#set_payee' do
      it 'sets payee from params' do
        get :show, params: { payee_id: payee.id, id: payment_config.id }
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
      end
    end

    describe '#set_payment_config' do
      context 'when payment config exists' do
        before { payment_config }

        it 'sets payment config with id param' do
          get :show, params: { payee_id: payee.id, id: payment_config.id }
          expect(controller.instance_variable_get(:@payment_config)).to eq(payment_config)
        end

        it 'sets payment config without id param' do
          controller.instance_variable_set(:@payee, payee)
          allow(controller).to receive(:params).and_return(ActionController::Parameters.new({ payee_id: payee.id }))
          controller.send(:set_payment_config)
          expect(controller.instance_variable_get(:@payment_config)).to eq(payment_config)
        end
      end

      context 'when payment config does not exist' do
        it 'renders not found error' do
          get :show, params: { payee_id: payee.id, id: 999 }
          expect(response).to have_http_status(:not_found)
        end
      end
    end
  end
end
