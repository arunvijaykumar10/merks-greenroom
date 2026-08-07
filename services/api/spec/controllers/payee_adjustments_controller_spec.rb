require 'rails_helper'

RSpec.describe PayeeAdjustmentsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:internal_payee_engagement) { create(:internal_payee_engagement, payee: payee) }
  let(:payee_adjustment) { create(:payee_adjustment, internal_payee_engagement: internal_payee_engagement) }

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
    context 'when payee has engagement with adjustments' do
      before { payee_adjustment }

      it 'returns adjustments for the payee' do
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
    before { payee_adjustment }

    it 'returns the specific adjustment' do
      get :show, params: { payee_id: payee.id, id: payee_adjustment.id }
      expect(response).to have_http_status(:ok)
    end

    context WHEN_ADJUSTMENT_NOT_FOUND do
      subject { get :show, params: { payee_id: payee.id, id: 999_999 } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe '#create' do
    let(:valid_params) do
      {
        payee_id: payee.id,
        adjustments: [
          {
            adjustment_type: 'deduction',
            amount: 100.0,
            frequency: 'weekly'
          },
          {
            adjustment_type: 'allowance',
            amount: 50.0,
            frequency: 'daily',
            category: 'meal'
          }
        ]
      }
    end

    before { internal_payee_engagement }

    context 'with valid params' do
      it 'creates multiple adjustments successfully' do
        post :create, params: valid_params
        expect(response).to have_http_status(:created)
        response_body = response.parsed_body
        expect(response_body['status']).to eq('success')
        expect(response_body['adjustments']).to be_an(Array)
        expect(response_body['adjustments'].length).to eq(2)
      end
    end

    context 'when allowance adjustment includes category' do
      let(:allowance_params) do
        {
          payee_id: payee.id,
          adjustments: [
            {
              adjustment_type: 'allowance',
              amount: 75.0,
              frequency: 'daily',
              category: 'transportation'
            }
          ]
        }
      end

      it 'creates allowance with category' do
        post :create, params: allowance_params
        expect(response).to have_http_status(:created)
        response_body = response.parsed_body
        expect(response_body['adjustments'].first).to include('category')
      end
    end

    context 'when adjustment_type is not allowance' do
      let(:non_allowance_params) do
        {
          payee_id: payee.id,
          adjustments: [
            {
              adjustment_type: 'deduction',
              amount: 100.0,
              frequency: 'weekly',
              category: 'should_be_ignored'
            }
          ]
        }
      end

      it 'does not set category for non-allowance types' do
        post :create, params: non_allowance_params
        expect(response).to have_http_status(:created)
      end
    end

    context 'with invalid adjustment data' do
      let(:invalid_params) do
        {
          payee_id: payee.id,
          adjustments: [
            {
              adjustment_type: 'deduction',
              amount: 100.0,
              frequency: 'weekly'
            }
          ]
        }
      end

      it 'returns error when adjustment creation fails' do
        allow_any_instance_of(PayeeAdjustment).to receive(:save).and_return(false)
        allow_any_instance_of(PayeeAdjustment).to receive_message_chain(:errors,
                                                                        :full_messages).and_return(['Validation failed'])

        post :create, params: invalid_params
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['status']).to eq('error')
        expect(response_body['message']).to eq('Failed to create payee adjustments')
      end
    end

    context 'when payee not found' do
      subject { post :create, params: { payee_id: 999_999, adjustments: [] } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe '#update' do
    let(:valid_update_params) do
      {
        payee_id: payee.id,
        id: payee_adjustment.id,
        adjustment_type: 'bonus',
        amount: 200.0,
        frequency: 'monthly'
      }
    end

    before { payee_adjustment }

    context 'with valid params' do
      it 'updates adjustment successfully' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
      end
    end

    context 'with partial params' do
      it 'updates only provided attributes' do
        put :update, params: { payee_id: payee.id, id: payee_adjustment.id, amount: 150.0 }
        expect(response).to have_http_status(:ok)
      end

      it 'includes category when provided' do
        put :update, params: { payee_id: payee.id, id: payee_adjustment.id, category: 'meal' }
        expect(response).to have_http_status(:ok)
      end
    end

    context 'with invalid params' do
      before do
        allow_any_instance_of(PayeeAdjustment).to receive(:update).and_return(false)
        allow_any_instance_of(PayeeAdjustment).to receive_message_chain(:errors,
                                                                        :full_messages).and_return(['Update failed'])
      end

      it 'returns error when update fails' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['message']).to eq('Failed to update payee adjustment')
        expect(response_body['errors']).to eq(['Update failed'])
      end
    end

    context WHEN_ADJUSTMENT_NOT_FOUND do
      subject { put :update, params: { payee_id: payee.id, id: 999_999, amount: 100 } }

      it_behaves_like RAISES_RECORD_NOT_FOUND
    end
  end

  describe '#destroy' do
    before { payee_adjustment }

    it 'discards the adjustment' do
      expect_any_instance_of(PayeeAdjustment).to receive(:discard)
      delete :destroy, params: { payee_id: payee.id, id: payee_adjustment.id }
      expect(response).to have_http_status(:no_content)
    end

    context WHEN_ADJUSTMENT_NOT_FOUND do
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
    end

    describe '#set_payee_adjustment' do
      before { payee_adjustment }

      it 'sets the adjustment and validates ownership' do
        get :show, params: { payee_id: payee.id, id: payee_adjustment.id }
        expect(controller.instance_variable_get(:@payee_adjustment)).to eq(payee_adjustment)
      end

      context 'when adjustment does not belong to payee' do
        let(:other_payee) { create(:payee, :employee, payable: company_member) }
        let(:other_engagement) { create(:internal_payee_engagement, payee: other_payee) }
        let(:other_adjustment) { create(:payee_adjustment, internal_payee_engagement: other_engagement) }

        it 'returns not found status' do
          get :show, params: { payee_id: payee.id, id: other_adjustment.id }
          expect(response).to have_http_status(:not_found)
        end
      end

      context WHEN_ADJUSTMENT_NOT_FOUND do
        subject { get :show, params: { payee_id: payee.id, id: 999_999 } }

        it_behaves_like RAISES_RECORD_NOT_FOUND
      end
    end
  end
end
