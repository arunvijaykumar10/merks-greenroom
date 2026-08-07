require 'rails_helper'

RSpec.describe SessionsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:employee_role) { create(:access_role, role_type: 'employee') }
  let(:company) { create(:company) }
  let(:company2) { create(:company) }
  let(:cognito_service) { double('CognitoService') }

  before do
    allow(Rails.application.config).to receive(:cognito).and_return(cognito_service)
    allow(controller).to receive(:log_company_access)
  end

  describe '#new' do
    it 'renders new template' do
      get :new
      expect(response).to have_http_status(:ok)
    end
  end

  describe '#create' do
    let(:valid_email) { user_profile.email }
    let(:invalid_email) { 'invalid@example.com' }

    context 'valid credentials' do
      before do
        allow(cognito_service).to receive(:get_sub_by_email).with(valid_email).and_return('cognito-sub-123')
      end

      it 'super admin redirects' do
        user_profile.update(super_admin: true)
        post :create, params: { email: valid_email }
        expect(session[:user_profile_id]).to eq(user_profile.id)
        expect(controller.instance_variable_get(:@redirect_path)).to eq(DASHBOARD_PATH)
        expect(response).to have_http_status(:ok)
      end

      it 'admin one company redirects dashboard' do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
        post :create, params: { email: valid_email }
        expect(session[:user_profile_id]).to eq(user_profile.id)
        expect(session[:current_company_id]).to eq(company.id)
        expect(controller.instance_variable_get(:@redirect_path)).to eq(DASHBOARD_PATH)
        expect(response).to have_http_status(:ok)
      end

      it 'admin multi company redirects to select' do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
        create(:company_member, profile: user_profile, company: company2, access_role: admin_role)
        allow(controller).to receive(:select_company_path).and_return(SELECT_COMPANY_PATH)
        post :create, params: { email: valid_email }
        expect(controller.instance_variable_get(:@redirect_path)).to eq(SELECT_COMPANY_PATH)
        expect(response).to have_http_status(:ok)
      end

      it 'admin no company unauthorized' do
        post :create, params: { email: valid_email }
        expect(response).to have_http_status(:unauthorized)
      end

      it 'employee active company redirects' do
        create(:company_member, profile: user_profile, company: company, access_role: employee_role)
        expect(controller).to receive(:select_company_and_redirect).with(user_profile, company).and_call_original
        post :create, params: { email: valid_email }
        expect(session[:current_company_id]).to eq(company.id)
        expect(controller.instance_variable_get(:@redirect_path)).to eq(DASHBOARD_PATH)
        expect(response).to have_http_status(:ok)
      end

      it 'employee inactive company unauthorized' do
        company.update(discarded_at: Time.current)
        create(:company_member, profile: user_profile, company: company, access_role: employee_role)
        post :create, params: { email: valid_email }
        expect(response).to have_http_status(:unauthorized)
      end

      it 'employee no company unauthorized' do
        post :create, params: { email: valid_email }
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context 'invalid credentials' do
      it 'invalid email unauthorized' do
        post :create, params: { email: invalid_email }
        expect(response).to have_http_status(:unauthorized)
      end

      it 'cognito nil unauthorized' do
        allow(cognito_service).to receive(:get_sub_by_email).with(valid_email).and_return(nil)
        post :create, params: { email: valid_email }
        expect(response).to have_http_status(:unauthorized)
      end

      it 'cognito empty unauthorized' do
        allow(cognito_service).to receive(:get_sub_by_email).with(valid_email).and_return('')
        post :create, params: { email: valid_email }
        expect(response).to have_http_status(:unauthorized)
      end

      it 'blank email unauthorized' do
        post :create, params: { email: '' }
        expect(response.status).to be_in([401, 429])
      end

      it 'discarded user unauthorized' do
        user_profile.update(discarded_at: Time.current)
        allow(cognito_service).to receive(:get_sub_by_email).with(valid_email).and_return('cognito-sub-123')
        post :create, params: { email: valid_email }
        expect(response.status).to be_in([401, 429])
      end

      it 'cognito exception logs error and returns false' do
        # Test that the authenticate_with_cognito method handles exceptions properly
        allow(cognito_service).to receive(:get_sub_by_email).with(valid_email).and_raise(StandardError.new('Cognito error'))

        # Verify the method returns false when exception occurs
        result = controller.send(:authenticate_with_cognito, valid_email)
        expect(result).to be false

        # Also test the full flow
        post :create, params: { email: valid_email }
        expect(response.status).to be_in([401, 429])
      end
    end

    it 'rate limit config present' do
      expect(described_class).to respond_to(:rate_limit)
    end
  end

  describe '#select_company_form' do
    before do
      session[:user_profile_id] = user_profile.id
      allow(Current).to receive(:user_profile).and_return(user_profile)
    end

    it 'super admin sees all' do
      user_profile.update(super_admin: true)
      get :select_company_form
      expect(controller.instance_variable_get(:@companies).to_a).to eq(Company.active.to_a)
      expect(response).to have_http_status(:ok)
    end

    it 'regular user sees own' do
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      get :select_company_form
      expect(controller.instance_variable_get(:@companies)).to eq(user_profile.companies.active)
      expect(response).to have_http_status(:ok)
    end
  end

  describe '#set_company' do
    before do
      session[:user_profile_id] = user_profile.id
      allow(Current).to receive(:user_profile).and_return(user_profile)
    end

    it 'valid company returns JWT token' do
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      expect(controller).to receive(:log_company_access)
      post :set_company, params: { company_id: company.id }

      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
      expect(json_response['app_token']).to be_present
      expect(json_response['company']['id']).to eq(company.id)
      expect(response).to have_http_status(:ok)

      # Verify token contains company_id
      decoded = JwtService.decode(json_response['app_token'])
      expect(decoded['company_id']).to eq(company.id)
      expect(decoded['user_id']).to eq(user_profile.id)
    end

    it 'invalid company unprocessable' do
      post :set_company, params: { company_id: 999 }
      expect(response).to have_http_status(:unprocessable_content)
    end

    it 'no access company unprocessable' do
      post :set_company, params: { company_id: company.id }
      expect(response).to have_http_status(:unprocessable_content)
    end

    it 'super admin override works' do
      user_profile.update(super_admin: true)
      post :set_company, params: { company_id: company.id }

      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
      expect(json_response['app_token']).to be_present
      expect(response).to have_http_status(:ok)
    end
  end

  describe '#destroy' do
    before do
      session[:user_profile_id] = user_profile.id
      session[:current_company_id] = company.id
      allow(Current).to receive_messages(user_profile: user_profile, company: company)
    end

    it 'clears session and logs' do
      expect(controller).to receive(:log_company_access)
      delete :destroy
      expect(session[:user_profile_id]).to be_nil
      expect(session[:current_company_id]).to be_nil
      expect(response).to have_http_status(:ok)
    end

    it 'does not log if no context' do
      allow(Current).to receive_messages(user_profile: nil, company: nil)
      expect(controller).not_to receive(:log_company_access)
      delete :destroy
    end
  end

  describe 'private methods' do
    before do
      allow(controller).to receive(:render)
    end

    it 'handle_super_admin_login sets path' do
      controller.send(:handle_super_admin_login)
      expect(controller.instance_variable_get(:@redirect_path)).to eq(DASHBOARD_PATH)
    end

    it 'handle_admin_login one company selects' do
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      allow(user_profile.companies).to receive(:active).and_return([company])
      expect(controller).to receive(:select_company_and_redirect).with(user_profile, company)
      controller.send(:handle_admin_login, user_profile)
    end

    it 'handle_admin_login multi sets select path' do
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      create(:company_member, profile: user_profile, company: company2, access_role: admin_role)
      allow(user_profile.companies).to receive(:active).and_return([company, company2])
      allow(controller).to receive(:select_company_path).and_return(SELECT_COMPANY_PATH)
      controller.send(:handle_admin_login, user_profile)
      expect(controller.instance_variable_get(:@redirect_path)).to eq(SELECT_COMPANY_PATH)
    end

    it 'handle_admin_login no companies renders unauthorized' do
      allow(user_profile.companies).to receive(:active).and_return([])
      expect(controller).to receive(:render_unauthorized).with('You are not assigned to any active companies.')
      controller.send(:handle_admin_login, user_profile)
    end

    it 'select_company_and_redirect sets session' do
      controller.send(:select_company_and_redirect, user_profile, company)
      expect(controller.session[:current_company_id]).to eq(company.id)
      expect(controller.instance_variable_get(:@redirect_path)).to eq('/dashboard')
    end
  end
end
