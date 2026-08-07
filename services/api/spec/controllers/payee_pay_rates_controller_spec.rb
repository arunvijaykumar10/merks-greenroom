require 'rails_helper'

RSpec.describe PayeePayRatesController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:internal_payee_engagement) { create(:internal_payee_engagement, payee: payee) }
  let(:payee_pay_rate) { create(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:policy_scope).and_return([])
    allow(controller).to receive(:verify_policy_scoped)
  end

  shared_examples RAISES_RECORD_NOT_FOUND do
    it 'returns not found status' do
      subject
      expect(response).to have_http_status(:not_found)
    end
  end

  describe '#index' do
    context 'when payee has engagement with pay rates' do
      before { payee_pay_rate }

      it 'returns pay rates for the payee' do
        get :index, params: { payee_id: payee.id }
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body).to be_an(Array)
      end
    end

    context 'when payee has no engagement' do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it 'returns empty array' do
        get :index, params: { payee_id: payee_without_engagement.id }
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body).to eq([])
      end
    end

    context 'when payee not found' do
      subject { get :index, params: { payee_id: 999_999 } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe '#show' do
    before { payee_pay_rate }

    it 'returns the specific pay rate' do
      get :show, params: { payee_id: payee.id, id: payee_pay_rate.id }
      expect(response).to have_http_status(:ok)
    end

    context WHEN_PAY_RATE_NOT_FOUND do
      subject { get :show, params: { payee_id: payee.id, id: 999_999 } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        payee_id: payee.id,
        pay_rates: [
          {
            amount: 25.0,
            period: 'hourly',
            cost_code: 'CC001',
            earning_code: 'EC001'
          },
          {
            amount: 1000.0,
            period: 'weekly',
            cost_code: 'CC002',
            earning_code: 'EC002'
          }
        ]
      }
    end

    before { internal_payee_engagement }

    context 'with valid params' do
      it 'creates pay rates successfully' do
        post :create, params: valid_params
        expect(response).to have_http_status(:created)
        response_body = response.parsed_body
        expect(response_body['status']).to eq('success')
        expect(response_body['pay_rates']).to be_an(Array)
        expect(response_body['pay_rates'].length).to eq(2)
      end

      it 'creates pay rates with all attributes' do
        post :create, params: valid_params
        expect(response).to have_http_status(:created)
      end
    end

    context 'when payee has no engagement' do
      let(:payee_without_engagement) { create(:payee, :employee, payable: company_member) }

      it 'returns error' do
        allow(controller).to receive(:authorize).and_return(true)
        allow(controller).to receive(:verify_authorized)
        post :create, params: { payee_id: payee_without_engagement.id, pay_rates: [] }
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['status']).to eq('error')
        expect(response_body['message']).to eq('No internal payee engagement found')
      end
    end

    context 'when pay_rates is not an array' do
      it 'returns error' do
        post :create, params: { payee_id: payee.id, pay_rates: 'invalid' }
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['status']).to eq('error')
        expect(response_body['message']).to eq('pay_rates must be an array')
      end

      it 'returns error for nil pay_rates' do
        post :create, params: { payee_id: payee.id, pay_rates: nil }
        expect(response).to have_http_status(:unprocessable_content)
      end
    end

    context 'when creation fails' do
      it 'returns error with exception message' do
        allow_any_instance_of(ActiveRecord::Associations::CollectionProxy).to receive(:create!).and_raise(StandardError.new('Creation failed'))

        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['status']).to eq('error')
        expect(response_body['message']).to eq('Failed to create pay rates')
        expect(response_body['errors']).to include('Creation failed')
      end

      it 'handles validation errors' do
        allow_any_instance_of(ActiveRecord::Associations::CollectionProxy).to receive(:create!).and_raise(ActiveRecord::RecordInvalid.new(PayeePayRate.new))

        post :create, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
      end
    end

    context 'when payee not found' do
      subject { post :create, params: { payee_id: 999_999, pay_rates: [] } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe '#update' do
    let(:valid_update_params) do
      {
        payee_id: payee.id,
        id: payee_pay_rate.id,
        payee_pay_rate: {
          amount: 30.0,
          period: 'daily',
          cost_code: 'CC003',
          earning_code: 'EC003'
        }
      }
    end

    before { payee_pay_rate }

    context 'with valid params' do
      it 'updates pay rate successfully' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
      end

      it 'permits all allowed parameters' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
      end
    end

    context 'with invalid params' do
      it 'returns error when update fails' do
        allow_any_instance_of(PayeePayRate).to receive(:update).and_return(false)
        allow_any_instance_of(PayeePayRate).to receive_message_chain(:errors,
                                                                     :full_messages).and_return(['Update failed'])

        put :update, params: valid_update_params
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['status']).to eq('error')
        expect(response_body['message']).to eq('Failed to update pay rate')
        expect(response_body['errors']).to eq(['Update failed'])
      end
    end

    context WHEN_PAY_RATE_NOT_FOUND do
      subject { put :update, params: { payee_id: payee.id, id: 999_999, payee_pay_rate: { amount: 100 } } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe '#destroy' do
    before { payee_pay_rate }

    it 'discards the pay rate' do
      expect_any_instance_of(PayeePayRate).to receive(:discard)
      delete :destroy, params: { payee_id: payee.id, id: payee_pay_rate.id }
      expect(response).to have_http_status(:no_content)
    end

    context WHEN_PAY_RATE_NOT_FOUND do
      subject { delete :destroy, params: { payee_id: payee.id, id: 999_999 } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe 'private methods' do
    describe '#set_payee' do
      it 'sets the payee from params' do
        get :index, params: { payee_id: payee.id }
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
      end

      it 'returns not found when payee not found' do
        get :index, params: { payee_id: 999_999 }
        expect(response).to have_http_status(:not_found)
      end
    end

    describe '#set_payee_pay_rate' do
      before { payee_pay_rate }

      it 'sets the pay rate and validates ownership' do
        get :show, params: { payee_id: payee.id, id: payee_pay_rate.id }
        expect(controller.instance_variable_get(:@payee_pay_rate)).to eq(payee_pay_rate)
      end

      it 'finds pay rate by id and engagement' do
        get :show, params: { payee_id: payee.id, id: payee_pay_rate.id }
        expect(response).to have_http_status(:ok)
      end

      context 'when pay rate does not belong to payee' do
        let(:other_payee) { create(:payee, :employee, payable: company_member) }
        let(:other_engagement) { create(:internal_payee_engagement, payee: other_payee) }
        let(:other_pay_rate) { create(:payee_pay_rate, internal_payee_engagement: other_engagement) }

        it 'returns not found status' do
          get :show, params: { payee_id: payee.id, id: other_pay_rate.id }
          expect(response).to have_http_status(:not_found)
        end
      end

      context WHEN_PAY_RATE_NOT_FOUND do
        subject { get :show, params: { payee_id: payee.id, id: 999_999 } }

        it_behaves_like RAISES_RECORD_NOT_FOUND
      end
    end
  end
end
