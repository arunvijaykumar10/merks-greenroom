require 'rails_helper'

RSpec.describe UserProfilesController, type: :controller do
  let(:user) { create(:user_profile) }
  let(:company) { create(:company) }
  let(:access_role) { create(:access_role) }
  let(:company_member) { create(:company_member, profile: user, company: company, access_role: access_role) }

  before do
    Current.user_profile = user
    Current.company = company
    allow(controller).to receive(:current_user).and_return(user)
    allow(controller).to receive(:authenticate_user)
    allow(controller).to receive(:set_company_context)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
  end

  describe 'GET #index' do
    it 'authorizes and returns user profiles' do
      allow(controller).to receive(:authorize).with(UserProfile)
      allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.all)
      get :index
      expect(response).to have_http_status(:ok)
    end

    it FORBIDDEN_RESPONSE_DESCRIPTION do
      allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)
      get :index
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe 'GET #me' do
    before { company_member }

    it 'returns current user profile with company info' do
      allow(controller).to receive(:authorize).with(user)
      get :me
      expect(response).to have_http_status(:ok)
    end

    it FORBIDDEN_RESPONSE_DESCRIPTION do
      allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)
      get :me
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe 'GET #show' do
    it 'returns specific user profile' do
      allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.where(id: user.id))
      allow(controller).to receive(:authorize).with(user)
      get :show, params: { id: user.id }
      expect(response).to have_http_status(:ok)
    end

    it FORBIDDEN_RESPONSE_DESCRIPTION do
      allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.none)
      get :show, params: { id: user.id }
      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'POST #create' do
    let(:cognito_service) { double('cognito_service') }
    let(:subject) { 'test-subject' }
    let(:user_params) { { first_name: 'John', last_name: 'Doe', email: 'john@example.com' } }

    before do
      allow(Rails.application.config).to receive(:cognito).and_return(cognito_service)
      allow(cognito_service).to receive(:get_sub_by_email).and_return(subject)
    end

    it 'creates new user and credential' do
      allow(controller).to receive(:authorize).with(kind_of(UserProfile))
      allow_any_instance_of(UserProfile).to receive(:save!).and_return(true)
      allow_any_instance_of(UserCredential).to receive(:save!).and_return(true)

      post :create, params: { user_profile: user_params }
      expect(response).to have_http_status(:ok)
    end

    it 'returns unauthorized when subject is blank' do
      allow(cognito_service).to receive(:get_sub_by_email).and_return(nil)

      post :create, params: { user_profile: user_params }
      expect(response).to have_http_status(:unauthorized)
    end

    it FORBIDDEN_RESPONSE_DESCRIPTION do
      allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)

      post :create, params: { user_profile: user_params }
      expect(response).to have_http_status(:forbidden)
    end

    it 'handles validation errors' do
      allow(controller).to receive(:authorize).with(kind_of(UserProfile))
      allow_any_instance_of(UserProfile).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(UserProfile.new))

      post :create, params: { user_profile: user_params }
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe 'PUT #update' do
    let(:user_params) { { first_name: 'Updated' } }

    it 'updates current user successfully' do
      allow(controller).to receive(:authorize).with(user, :update?)
      allow(user).to receive(:update!).and_return(true)
      allow(controller).to receive(:load_last_company_access)

      put :update, params: { id: user.id, user_profile: user_params }
      expect(response).to have_http_status(:ok)
    end

    it 'handles validation errors' do
      allow(UserProfile).to receive(:find).with(user.id.to_s).and_return(user)
      allow(controller).to receive(:authorize).with(user, :update?)
      allow(user).to receive(:update!).and_raise(ActiveRecord::RecordInvalid.new(user))
      allow(user).to receive(:errors).and_return(double(full_messages: ['Error']))

      put :update, params: { id: user.id, user_profile: user_params }
      expect(response).to have_http_status(:unprocessable_content)
    end

    it 'updates company role when role_id is present' do
      allow(controller).to receive(:authorize).with(user, :update?)
      allow(user).to receive(:update!).and_return(true)
      allow(controller).to receive(:update_company_role).with(user, '123')
      allow(controller).to receive(:load_last_company_access)

      put :update, params: { id: user.id, user_profile: user_params, role_id: '123' }
      expect(response).to have_http_status(:ok)
    end

    it FORBIDDEN_RESPONSE_DESCRIPTION do
      allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)

      put :update, params: { id: user.id, user_profile: user_params }
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe 'POST #create' do
    it 'calls upsert method' do
      allow(controller).to receive(:upsert)
      post :create
      expect(controller).to have_received(:upsert)
    end
  end

  describe 'PATCH #activate' do
    it 'activates user' do
      allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.where(id: user.id))
      allow(controller).to receive(:authorize).with(user)
      allow(user).to receive(:update).with(active: true).and_return(true)

      patch :activate, params: { id: user.id }
      expect(response).to have_http_status(:ok)
    end

    it 'handles RecordNotFound error' do
      allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.where(id: 999_999))
      allow(UserProfile).to receive(:find).and_raise(ActiveRecord::RecordNotFound)

      patch :activate, params: { id: 999_999 }
      expect(response).to have_http_status(:not_found)
    end

    it FORBIDDEN_RESPONSE_DESCRIPTION do
      allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.none)
      patch :activate, params: { id: user.id }
      expect(response).to have_http_status(:not_found)
    end

    context 'when update fails' do
      it 'returns error' do
        allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.where(id: user.id))
        allow(controller).to receive(:authorize).with(user)
        allow_any_instance_of(UserProfile).to receive(:update).with(active: true).and_return(false)
        allow_any_instance_of(UserProfile).to receive(:errors).and_return(double(full_messages: ['Error']))

        patch :activate, params: { id: user.id }
        expect(response).to have_http_status(:unprocessable_content)
      end
    end
  end

  describe 'GET #existing_user' do
    let!(:super_admin) { create(:user_profile, super_admin: true) }
    let!(:regular_user) { create(:user_profile, super_admin: false) }

    before do
      allow(CompanyMember).to receive(:company_profile_ids).and_return([user.id])
    end

    it 'returns users excluding company members and super admins' do
      allow(controller).to receive(:authorize).with(UserProfile)
      get :existing_user
      expect(response).to have_http_status(:ok)
    end

    it FORBIDDEN_RESPONSE_DESCRIPTION do
      allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)
      get :existing_user
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe 'GET #all_payees' do
    let!(:payees) { create_list(:payee, 2) }

    it 'returns payees from admin accessible companies' do
      allow(controller).to receive(:authorize).with(user, :all_payees?)
      allow(Company).to receive(:admin_accessible_by).with(user).and_return(Company.where(id: [1, 2]))
      allow(Payee).to receive_message_chain(:joins, :where).and_return(payees)

      get :all_payees
      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
    end
  end

  describe 'GET #all_audit_logs' do
    let!(:audit_logs) { create_list(:audit_log, 2) }

    before do
      allow_any_instance_of(AuditLog).to receive(:activity_message).and_return('Test message')
    end

    it 'returns audit logs from admin accessible companies' do
      allow(controller).to receive(:authorize).with(user, :all_payees?)
      allow(Company).to receive(:admin_accessible_by).with(user).and_return(Company.where(id: [1, 2]))
      allow(AuditLog).to receive_message_chain(:where, :order, :limit).and_return(audit_logs)

      get :all_audit_logs
      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
      expect(json_response['data']).to be_an(Array)
    end
  end

  describe 'private methods' do
    describe '#load_last_company_access' do
      it 'falls back to any company membership when no access role found' do
        user_without_role = create(:user_profile)
        create(:company_member, profile: user_without_role, company: company, access_role: nil)

        allow(controller).to receive(:current_user).and_return(user_without_role)
        allow(controller).to receive(:authorize).with(user_without_role)

        get :me
        expect(response).to have_http_status(:ok)
      end
    end

    describe '#update_company_role' do
      it 'updates company member access role' do
        new_role = create(:access_role)
        allow(controller).to receive(:authorize).with(user, :update?)
        allow(user).to receive(:update!).and_return(true)
        allow(controller).to receive(:load_last_company_access)

        company_member # ensure company member exists
        expect_any_instance_of(CompanyMember).to receive(:update!).with(access_role_id: new_role.id.to_s)

        put :update, params: { id: user.id, user_profile: { first_name: 'Updated' }, role_id: new_role.id }
        expect(response).to have_http_status(:ok)
      end
    end

    describe '#render_not_found' do
      it 'renders not found response when RecordNotFound raised in activate' do
        # Make policy_scope return empty relation to trigger RecordNotFound in find_user
        allow(controller).to receive(:policy_scope).with(UserProfile).and_return(UserProfile.none)

        patch :activate, params: { id: 999_999 }
        expect(response).to have_http_status(:not_found)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq('Resource not found')
      end
    end
  end
end
