require 'rails_helper'

RSpec.describe UserInvitationsController, type: :controller do
  let(:current_user) { create(:user_profile, super_admin: true) }
  let(:company) { create(:company) }
  let(:access_role) { create(:access_role) }
  let(:admin_access_role) { create(:access_role, role_type: 'admin') }
  let(:cognito_service) { instance_double(CognitoService) }
  let(:existing_email) { 'existing@example.com' }

  before do
    Current.user_profile = current_user
    Current.company = company
    allow(controller).to receive(:require_authentication)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive_messages(authorize: true, current_user: current_user, current_company: company)

    # Mock Cognito service
    allow(Rails.application.config).to receive(:cognito).and_return(cognito_service)
    allow(cognito_service).to receive_messages(user_exists?: false, get_sub_by_email: 'test-user-id',
                                               invite_user: double(user: double(attributes: [double(name: 'sub', value: 'test-user-id')])))
  end

  after do
    Current.reset
  end

  describe 'POST #create' do
    context 'with super admin params' do
      let(:params) do
        {
          invitation: {
            email: 'admin@example.com',
            super_admin: true,
            first_name: 'John',
            last_name: 'Doe'
          }
        }
      end

      it 'creates super admin user and returns success response' do
        post :create, params: params, format: :json
        expect(response).to have_http_status(:ok)
        response_body = response.parsed_body
        expect(response_body['message']).to eq(SUCCESS_MESSAGE)
        expect(response_body['user']).to be_present
      end
    end

    context 'with regular user params' do
      let(:params) do
        {
          invitation: {
            email: 'user@example.com',
            access_role_id: access_role.id,
            first_name: 'Jane',
            last_name: 'Smith'
          }
        }
      end

      it 'creates regular user with role and returns success response' do
        post :create, params: params, format: :json
        expect(response).to have_http_status(:ok)
        response_body = response.parsed_body
        expect(response_body['message']).to eq(SUCCESS_MESSAGE)
        expect(response_body['user']).to be_present
      end
    end

    context 'with invalid params' do
      let(:params) do
        {
          invitation: {
            email: '',
            first_name: 'Test'
          }
        }
      end

      it ERROR_RESPONSE_DESCRIPTION do
        post :create, params: params, format: :json

        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['error']).to be_present
      end
    end

    context 'when cognito service fails' do
      let(:params) do
        {
          invitation: {
            email: 'test@example.com',
            first_name: 'Test',
            last_name: 'User'
          }
        }
      end

      before do
        allow(cognito_service).to receive(:invite_user).and_raise(StandardError.new('Cognito error'))
      end

      it ERROR_RESPONSE_DESCRIPTION do
        post :create, params: params, format: :json

        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['error']).to eq('Failed to create Cognito user')
      end
    end

    context 'with missing required params' do
      it 'returns error for missing invitation params' do
        post :create, params: {}, format: :json

        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['error']).to be_present
      end
    end

    context 'with invalid email format' do
      let(:params) do
        {
          invitation: {
            email: 'invalid-email',
            first_name: 'Test',
            last_name: 'User'
          }
        }
      end

      it ERROR_RESPONSE_DESCRIPTION do
        post :create, params: params, format: :json

        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['error']).to be_present
      end
    end

    context 'when user already exists' do
      let!(:existing_user) { create(:user_profile, email: existing_email) }
      let(:params) do
        {
          invitation: {
            email: existing_email,
            first_name: 'Test',
            last_name: 'User'
          }
        }
      end

      before do
        allow(cognito_service).to receive(:user_exists?).with(existing_email).and_return(true)
      end

      it 'returns existing user successfully' do
        post :create, params: params, format: :json

        expect(response).to have_http_status(:ok)
        response_body = response.parsed_body
        expect(response_body['message']).to eq(SUCCESS_MESSAGE)
        expect(response_body['user']).to be_present
      end
    end

    context 'permission restrictions' do
      context 'when super admin tries to create admin user' do
        let(:params) do
          {
            invitation: {
              email: 'admin@example.com',
              access_role_id: admin_access_role.id,
              first_name: 'Admin',
              last_name: 'User'
            }
          }
        end

        it ERROR_RESPONSE_DESCRIPTION do
          post :create, params: params, format: :json

          expect(response).to have_http_status(:unprocessable_content)
          response_body = response.parsed_body
          expect(response_body['error']).to eq('Super admin cannot create admin users')
        end
      end

      context 'when admin tries to create super admin user' do
        let(:admin_user) { create(:user_profile, super_admin: false) }
        let(:params) do
          {
            invitation: {
              email: 'superadmin@example.com',
              super_admin: true,
              first_name: 'Super',
              last_name: 'Admin'
            }
          }
        end

        before do
          Current.user_profile = admin_user
          allow(controller).to receive(:current_user).and_return(admin_user)
        end

        it ERROR_RESPONSE_DESCRIPTION do
          post :create, params: params, format: :json

          expect(response).to have_http_status(:unprocessable_content)
          response_body = response.parsed_body
          expect(response_body['error']).to eq('Admin cannot create super admin users')
        end
      end
    end
  end
end
