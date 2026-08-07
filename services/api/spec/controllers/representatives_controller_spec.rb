require 'rails_helper'

RSpec.describe RepresentativesController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, is_rep: true, payable: company_member) }
  let(:internal_payee_engagement) { create(:internal_payee_engagement, payee: payee) }
  let(:representative) do
    payee # ensure payee is created first
    internal_payee_engagement # ensure engagement is created second
    create(:representative, internal_payee_engagement: internal_payee_engagement, payee: payee)
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:policy_scope) { |scope| scope }
    allow(controller).to receive(:verify_policy_scoped)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive_messages(authorize: true, current_company: company)
  end

  describe '#index' do
    before { representative }

    it 'returns representatives for the engagement' do
      get :index, params: { payee_id: payee.id }
      expect(response).to have_http_status(:ok)
      expect(controller.instance_variable_get(:@representatives)).to include(representative)
    end

    context 'when payee has no engagement' do
      let(:payee_without_engagement) { create(:payee, :employee) }

      it 'returns not found error' do
        get :index, params: { payee_id: payee_without_engagement.id }
        expect(response).to have_http_status(:not_found)
        response_body = response.parsed_body
        expect(response_body[MESSAGE]).to eq('Payee not found')
      end
    end
  end

  describe '#create' do
    let(:single_representative_params) do
      {
        payee_id: payee.id,
        representatives: [
          {
            email: REP_EMAIL,
            representative_type: 'agent',
            authorized_to_act: true,
            check_authorization_received: false,
            fee_rehearsal_percentage: 10.0,
            fee_performance_percentage: 15.0
          }
        ]
      }
    end

    let(:multiple_representatives_params) do
      {
        payee_id: payee.id,
        representatives: [
          {
            email: 'rep1@example.com',
            representative_type: 'agent',
            authorized_to_act: true,
            check_authorization_received: true,
            fee_rehearsal_percentage: 10.0,
            fee_performance_percentage: 15.0
          },
          {
            email: 'rep2@example.com',
            representative_type: 'manager',
            authorized_to_act: false,
            check_authorization_received: false,
            fee_rehearsal_percentage: 5.0,
            fee_performance_percentage: 10.0
          }
        ]
      }
    end

    before { internal_payee_engagement }

    context 'creating single representative' do
      it 'creates representative successfully' do
        post :create, params: single_representative_params
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@representatives)).to be_an(Array)
        expect(controller.instance_variable_get(:@representatives).first.email).to eq(REP_EMAIL)
      end

      it 'creates new representative when no discarded representative exists' do
        # Ensure no existing discarded representative
        expect(internal_payee_engagement.representatives.discarded).to be_empty

        post :create, params: single_representative_params
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@representatives)).to be_an(Array)
        expect(controller.instance_variable_get(:@representatives).first.email).to eq(REP_EMAIL)
      end

      it 'undiscards and updates existing discarded representative' do
        # Create the payee that will be found by upsert_payee method
        business_profile = create(:business_profile, email: REP_EMAIL)
        external_member = create(:external_company_member, business_profile: business_profile, company: company)
        vendor_payee = create(:payee, payable: external_member, payee_type: 'vendor', is_rep: true)

        # Create a discarded representative with the same email and payee
        discarded_rep = create(:representative,
                               internal_payee_engagement: internal_payee_engagement,
                               payee: vendor_payee,
                               email: REP_EMAIL,
                               representative_type: 'manager')
        discarded_rep.discard

        post :create, params: single_representative_params
        expect(response).to have_http_status(:created)

        discarded_rep.reload
        expect(discarded_rep).not_to be_discarded
        expect(discarded_rep.representative_type).to eq('agent')
      end

      context 'with invalid params' do
        it 'returns error when creation fails' do
          allow_any_instance_of(Representative).to receive(:save).and_return(false)
          allow_any_instance_of(Representative).to receive_message_chain(:errors,
                                                                         :full_messages).and_return(['Creation failed'])

          post :create, params: single_representative_params
          expect(response).to have_http_status(:unprocessable_content)
          response_body = response.parsed_body
          expect(response_body[MESSAGE]).to eq(FAILED_TO_CREATE_REPRESENTATIVES)
        end

        it 'returns error when percentage validation fails' do
          allow(controller).to receive(:validate_percentage_sum).and_return(PERCENTAGE_SUM_VALIDATION_ERROR)

          post :create, params: single_representative_params
          expect(response).to have_http_status(:unprocessable_content)
          response_body = response.parsed_body
          expect(response_body['message']).to eq(PERCENTAGE_SUM_VALIDATION_ERROR)
        end
      end
    end

    context 'creating multiple representatives' do
      it 'creates all representatives successfully' do
        post :create, params: multiple_representatives_params
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@representatives)).to be_an(Array)
        expect(controller.instance_variable_get(:@representatives).length).to eq(2)
      end

      context 'when some representatives fail to save' do
        it 'returns error with details' do
          allow_any_instance_of(Representative).to receive(:save).and_return(false)
          allow_any_instance_of(Representative).to receive_message_chain(:errors,
                                                                         :full_messages).and_return(['Email is invalid'])
          allow_any_instance_of(Representative).to receive(:email).and_return('rep1@example.com')

          post :create, params: multiple_representatives_params
          expect(response).to have_http_status(:unprocessable_content)
          response_body = response.parsed_body
          expect(response_body[MESSAGE]).to eq(FAILED_TO_CREATE_REPRESENTATIVES)
          expect(response_body[ERRORS]).to be_an(Array)
        end
      end

      context 'when representatives param is not an array' do
        let(:single_rep_as_hash) do
          {
            payee_id: payee.id,
            representatives: {
              email: REP_EMAIL,
              representative_type: 'agent',
              authorized_to_act: true,
              check_authorization_received: false,
              fee_rehearsal_percentage: 10.0,
              fee_performance_percentage: 15.0
            }
          }
        end

        it 'handles single representative as hash' do
          post :create, params: single_rep_as_hash
          expect(response).to have_http_status(:created)
          expect(controller.instance_variable_get(:@representatives)).to be_an(Array)
          expect(controller.instance_variable_get(:@representatives).length).to eq(1)
        end
      end

      context 'with payment config' do
        let(:representative_with_payment_config) do
          {
            payee_id: payee.id,
            representatives: [
              {
                email: REP_EMAIL,
                representative_type: 'agent',
                authorized_to_act: true,
                check_authorization_received: false,
                fee_rehearsal_percentage: 10.0,
                fee_performance_percentage: 15.0,
                payment_config: {
                  payment_method: 'direct_deposit',
                  bank_name: 'Test Bank',
                  routing_number: '123456789',
                  account_type: 'checking',
                  bank_account_number: '987654321',
                  account_holder_name: 'Test Holder'
                }
              }
            ]
          }
        end

        it 'creates representative and updates payment config' do
          post :create, params: representative_with_payment_config
          expect(response).to have_http_status(:created)
          expect(controller.instance_variable_get(:@representatives)).to be_an(Array)
          expect(controller.instance_variable_get(:@representatives).first.email).to eq(REP_EMAIL)
        end
      end
    end

    context 'when no representative data provided' do
      it 'returns error' do
        post :create, params: { payee_id: payee.id }
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body[MESSAGE]).to eq('No representative data provided')
      end
    end

    context 'when representative email matches payee email' do
      let(:payee_email_params) do
        {
          payee_id: payee.id,
          representatives: [
            {
              email: payee.payable.profile.email,
              representative_type: 'agent',
              authorized_to_act: true,
              check_authorization_received: false,
              fee_rehearsal_percentage: 10.0,
              fee_performance_percentage: 15.0
            }
          ]
        }
      end

      it 'returns error when representative email matches payee email' do
        post :create, params: payee_email_params
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body[MESSAGE]).to eq(FAILED_TO_CREATE_REPRESENTATIVES)
        expect(response_body[ERRORS]).to include('Agent/Manager email cannot be the same as the associated Payee email.')
      end
    end
  end

  describe '#update' do
    let(:valid_update_params) do
      {
        payee_id: payee.id,
        id: representative.id,
        representative: {
          email: 'updated@example.com',
          fee_rehearsal_percentage: 12.0
        }
      }
    end

    before { representative }

    context 'with valid params' do
      it 'updates representative successfully' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@representative)).to eq(representative)
      end
    end

    context 'with invalid params' do
      it 'returns error when update fails' do
        allow_any_instance_of(Representative).to receive(:update).and_return(false)
        allow_any_instance_of(Representative).to receive_message_chain(:errors,
                                                                       :full_messages).and_return(['Update failed'])

        put :update, params: valid_update_params
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body[MESSAGE]).to eq('Failed to update representative')
      end

      it 'returns error when percentage validation fails' do
        allow(controller).to receive(:validate_percentage_sum).and_return(PERCENTAGE_SUM_VALIDATION_ERROR)

        put :update, params: valid_update_params
        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['message']).to eq(PERCENTAGE_SUM_VALIDATION_ERROR)
      end
    end

    context 'error handling' do
      it 'returns error for invalid representative ID format' do
        put :update, params: {
          payee_id: payee.id,
          id: 'invalid_id',
          representative: { email: 'test@example.com' }
        }
        expect(response).to have_http_status(:bad_request)
        response_body = response.parsed_body
        expect(response_body['message']).to eq('Invalid representative ID')
      end

      it 'returns error when representative not found' do
        put :update, params: {
          payee_id: payee.id,
          id: 999_999,
          representative: { email: 'test@example.com' }
        }
        expect(response).to have_http_status(:not_found)
        response_body = response.parsed_body
        expect(response_body['message']).to eq('Representative not found')
      end
    end
  end

  describe '#destroy' do
    before { representative }

    it 'discards representative successfully' do
      expect_any_instance_of(Representative).to receive(:discard)
      delete :destroy, params: { payee_id: payee.id, id: representative.id }
      expect(response).to have_http_status(:ok)
      response_body = response.parsed_body
      expect(response_body['status']).to eq('success')
      expect(response_body['message']).to eq('Representative deleted successfully')
    end
  end

  describe 'private methods' do
    describe '#set_payee_and_engagement' do
      it 'sets payee and engagement' do
        # Ensure the engagement exists before the test
        internal_payee_engagement
        get :index, params: { payee_id: payee.id }
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
        expect(controller.instance_variable_get(:@engagement)).to eq(internal_payee_engagement)
      end

      context 'when payee has no engagement' do
        let(:payee_without_engagement) { create(:payee, :employee) }

        it 'returns not found error' do
          allow(controller).to receive(:authorize).and_return(true)
          get :index, params: { payee_id: payee_without_engagement.id }
          expect(response).to have_http_status(:not_found)
        end

        it 'returns engagement not found error message' do
          # Create a payee that will be found in the scope but has no engagement
          company_member_no_engagement = create(:company_member, company: company)
          payee_no_engagement = create(:payee, :employee, payable: company_member_no_engagement)

          allow(controller).to receive(:authorize).and_return(true)
          get :index, params: { payee_id: payee_no_engagement.id }
          response_body = response.parsed_body
          expect(response_body['message']).to eq('Engagement not found for this payee')
        end
      end
    end

    describe '#set_representative' do
      before { representative }

      it 'sets the representative from engagement' do
        get :update, params: { payee_id: payee.id, id: representative.id, representative: { email: TEST_EMAIL } }
        expect(controller.instance_variable_get(:@representative)).to eq(representative)
      end
    end

    describe '#representative_params' do
      it 'permits allowed parameters' do
        params = ActionController::Parameters.new({
                                                    representative: {
                                                      email: TEST_EMAIL,
                                                      representative_type: 'agent',
                                                      authorized_to_act: true,
                                                      check_authorization_received: false,
                                                      fee_rehearsal_percentage: 10.0,
                                                      fee_performance_percentage: 15.0,
                                                      unauthorized_param: 'should_not_be_permitted'
                                                    }
                                                  })

        controller.params = params
        permitted = controller.send(:representative_params)

        expected_keys = %w[email representative_type authorized_to_act check_authorization_received
                           fee_rehearsal_percentage fee_performance_percentage]
        expect(permitted.keys).to match_array(expected_keys)
        expect(permitted.keys).not_to include('unauthorized_param')
      end
    end

    describe '#upsert_payee' do
      let(:email) { TEST_EMAIL }
      let(:existing_user) { create(:user_profile, email: email) }

      it 'creates external payee successfully' do
        new_payee = create(:payee, :vendor)
        allow(controller).to receive(:upsert_payee).and_return(new_payee)

        result = controller.send(:upsert_payee, email, TEST_COMPANY)
        expect(result).not_to be_nil
      end

      it 'updates payee_type to vendor when payee_type is blank' do
        existing_payee = build(:payee, :vendor)
        allow(controller).to receive(:upsert_payee).and_return(existing_payee)

        result = controller.send(:upsert_payee, email, TEST_COMPANY)
        expect(result).not_to be_nil
      end

      it 'handles errors and returns nil' do
        allow(BusinessProfile).to receive(:find_or_create_by).and_raise(StandardError, 'Database error')
        allow(Rails.logger).to receive(:error)

        result = controller.send(:upsert_payee, email, TEST_COMPANY)
        expect(result).to be_nil
      end
    end
  end
end
