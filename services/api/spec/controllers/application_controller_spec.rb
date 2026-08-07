require 'rails_helper'

RSpec.describe ApplicationController, type: :controller do
  controller do
    skip_after_action :verify_policy_scoped
    skip_after_action :verify_authorized
    skip_before_action :set_company_context

    def index
      set_company_context unless skip_company_context_for_super_admin?
      render json: { status: 'ok' }
    end

    def show
      render json: { status: 'ok' }
    end

    def create
      render json: { status: 'ok' }
    end

    public :current_user, :current_company
  end

  let(:user_profile) { create(:user_profile) }
  let(:super_admin) { create(:user_profile, super_admin: true) }
  let(:company) { create(:company) }
  let(:admin_role) { create(:access_role, :admin) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
  end

  describe 'authentication' do
    it 'requires authentication by default' do
      allow(Current).to receive(:user_profile).and_return(nil)
      allow(controller).to receive(:authenticate_user).and_call_original
      allow(controller).to receive(:request_authentication)

      get :index
      expect(controller).to have_received(:request_authentication)
    end

    it 'allows authenticated users' do
      get :index
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'transaction wrapping' do
    it 'wraps non-read actions in transaction' do
      expect(ActiveRecord::Base).to receive(:transaction).and_yield
      post :create
    end

    it 'does not wrap read actions in transaction' do
      expect(ActiveRecord::Base).not_to receive(:transaction)
      get :index
    end
  end

  describe 'error handling' do
    it 'handles UnauthorizedError' do
      allow(controller).to receive(:index).and_raise(UnauthorizedError)
      get :index
      expect(response).to have_http_status(:unauthorized)
    end

    it 'handles ValidationFailed' do
      error = ValidationFailed.new(['Test error'])
      allow(controller).to receive(:index).and_raise(error)
      get :index
      expect(response).to have_http_status(:unprocessable_content)
    end

    it 'handles Pundit::NotAuthorizedError' do
      allow(controller).to receive(:index).and_raise(Pundit::NotAuthorizedError)
      get :index
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe 'company context' do
    before do
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
    end

    context 'when user has one company' do
      it 'automatically sets company context' do
        session[:current_company_id] = nil
        allow(Current).to receive(:company).and_return(nil)
        allow(user_profile).to receive(:companies).and_return([company])
        allow(controller).to receive(:log_company_access)
        allow(Current).to receive(:company=)

        get :index

        expect(session[:current_company_id]).to eq(company.id)
        expect(controller).to have_received(:log_company_access)
      end
    end

    context 'when user has multiple companies' do
      let(:company2) { create(:company) }

      before do
        create(:company_member, profile: user_profile, company: company2, access_role: admin_role)
        allow(user_profile).to receive(:companies).and_return([company, company2])
        allow(controller).to receive(:select_company_path).and_return(SELECT_COMPANY_PATH)
      end

      it 'redirects to company selection' do
        session[:current_company_id] = nil
        allow(Current).to receive(:company).and_return(nil)
        allow(controller).to receive(:redirect_to)
        allow(controller).to receive(:params).and_return({ controller: 'test', action: 'index' })

        get :index

        expect(controller).to have_received(:redirect_to).with(SELECT_COMPANY_PATH,
                                                               alert: 'Please select a company to proceed.')
      end
    end

    context 'when company ID in session is valid but user has no access' do
      let(:other_company) { create(:company) }

      it 'clears session and redirects to select company' do
        session[:current_company_id] = other_company.id
        allow(Current).to receive(:company).and_return(nil)
        allow(user_profile.companies).to receive(:find_by).with(id: other_company.id).and_return(nil)
        allow(controller).to receive(:clear_company_session_and_redirect)

        get :index

        expect(controller).to have_received(:clear_company_session_and_redirect)
      end
    end

    context 'when user has no companies' do
      before do
        allow(user_profile).to receive(:companies).and_return([])
        allow(controller).to receive(:login_path).and_return(LOGIN_PATH)
      end

      it 'redirects to login with error' do
        session[:current_company_id] = nil
        allow(Current).to receive(:company).and_return(nil)
        allow(controller).to receive(:register_path).and_return(REGISTER_PATH)
        allow(controller).to receive(:redirect_to)

        get :index

        expect(controller).to have_received(:redirect_to).with(REGISTER_PATH,
                                                               alert: 'Please complete your company setup.')
      end
    end

    context 'when Current.company is already set' do
      it 'skips company context setting' do
        allow(Current).to receive(:company).and_return(company)
        expect(controller).not_to receive(:handle_no_company_selected)

        get :index
        expect(response).to have_http_status(:ok)
      end
    end

    context 'when Current.user_profile is nil' do
      it 'skips company context setting' do
        allow(Current).to receive(:user_profile).and_return(nil)
        allow(controller).to receive(:authenticate_user).and_call_original
        allow(controller).to receive(:request_authentication)
        expect(controller).not_to receive(:handle_no_company_selected)

        get :index
        expect(controller).to have_received(:request_authentication)
      end
    end

    context 'when company ID in session is invalid' do
      it 'clears session and redirects' do
        session[:current_company_id] = 999_999
        allow(Current).to receive(:company).and_return(nil)
        allow(user_profile.companies).to receive_message_chain(:active, :find_by).with(id: 999_999).and_return(nil)
        allow(controller).to receive(:clear_company_session_and_redirect)

        get :index

        expect(controller).to have_received(:clear_company_session_and_redirect)
      end

      it 'handles company found but user has no access' do
        other_company = create(:company)
        session[:current_company_id] = other_company.id
        allow(Current).to receive(:company).and_return(nil)
        allow(user_profile.companies).to receive_message_chain(:active,
                                                               :find_by).with(id: other_company.id).and_return(nil)
        allow(controller).to receive(:clear_company_session_and_redirect)

        get :index

        expect(controller).to have_received(:clear_company_session_and_redirect)
      end
    end
  end

  describe 'super admin context skipping' do
    before do
      allow(Current).to receive(:user_profile).and_return(super_admin)
      allow(controller).to receive(:params).and_return({ controller: 'company_reviews' })
    end

    it 'skips company context for super admin on specific controllers' do
      expect(controller).not_to receive(:set_company_context)
      get :index
    end

    it 'does not skip company context for non-super admin' do
      allow(Current).to receive(:user_profile).and_return(user_profile)
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      session[:current_company_id] = company.id

      get :index
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'helper methods' do
    it '#current_user returns Current.user_profile' do
      expect(controller.current_user).to eq(user_profile)
    end

    it '#current_company returns Current.company' do
      expect(controller.current_company).to eq(company)
    end

    it '#pundit_user returns Current.user_profile' do
      expect(controller.send(:pundit_user)).to eq(user_profile)
    end
  end

  describe 'private methods' do
    describe '#parse_subject_from_auth_header' do
      let(:token) { 'valid.jwt.token' }
      let(:decoded_token) { [{ 'sub' => 'user-123' }] }

      before do
        request.headers['Authorization'] = "Bearer #{token}"
        allow(Rails.application.config.cognito).to receive(:decode_token).with(token).and_return(decoded_token)
      end

      it 'returns subject from valid token' do
        result = controller.send(:parse_subject_from_auth_header)
        expect(result).to eq('user-123')
      end

      it 'raises UnauthorizedError for blank token' do
        request.headers['Authorization'] = nil
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end

      it 'raises UnauthorizedError for invalid token' do
        allow(Rails.application.config.cognito).to receive(:decode_token).and_return(nil)
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end

      it 'raises UnauthorizedError for empty string token' do
        request.headers['Authorization'] = 'Bearer '
        allow(Rails.application.config.cognito).to receive(:decode_token).and_return(nil)
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end
    end

    describe '#log_company_access' do
      it 'creates company access log' do
        expect(CompanyAccessLog).to receive(:create!).with(
          user_profile: user_profile,
          company: company,
          action_type: 'login'
        )
        controller.send(:log_company_access, user_profile, company, 'login')
      end

      it 'handles creation errors gracefully' do
        allow(CompanyAccessLog).to receive(:create!).and_raise(ActiveRecord::RecordInvalid.new(CompanyAccessLog.new))
        allow(Rails.logger).to receive(:error)

        controller.send(:log_company_access, user_profile, company, 'login')
        expect(Rails.logger).to have_received(:error)
      end

      it 'returns early when user_profile is nil' do
        expect(CompanyAccessLog).not_to receive(:create)
        controller.send(:log_company_access, nil, company, 'login')
      end

      it 'returns early when company is nil' do
        expect(CompanyAccessLog).not_to receive(:create)
        controller.send(:log_company_access, user_profile, nil, 'login')
      end
    end

    describe '#skip_pundit?' do
      %w[sessions user_registrations access_roles].each do |controller_name|
        it "returns true for #{controller_name} controller" do
          allow(controller).to receive(:params).and_return({ controller: controller_name })
          expect(controller.send(:skip_pundit?)).to be true
        end
      end

      it 'returns false for user_profiles controller' do
        allow(controller).to receive(:params).and_return({ controller: 'user_profiles' })
        expect(controller.send(:skip_pundit?)).to be false
      end

      it 'returns false for other controllers' do
        allow(controller).to receive(:params).and_return({ controller: 'companies' })
        expect(controller.send(:skip_pundit?)).to be false
      end
    end

    describe '#skip_company_context?' do
      it 'returns true for super admin on company_reviews controller' do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow(controller).to receive(:params).and_return({ controller: 'company_reviews' })
        expect(controller.send(:skip_company_context?)).to be true
      end

      it 'returns false for regular user' do
        allow(controller).to receive(:params).and_return({ controller: 'company_reviews' })
        expect(controller.send(:skip_company_context?)).to be false
      end
    end

    describe '#force_json' do
      it 'sets request format to json' do
        controller.send(:force_json)
        expect(request.format).to eq(:json)
      end
    end

    describe '#pundit_context' do
      it 'returns hash with user_profile and company' do
        result = controller.send(:pundit_context)
        expect(result).to eq({ user_profile: user_profile, company: company })
      end
    end

    describe '#handle_no_company_selected' do
      it 'sets company for user with one company' do
        allow(user_profile).to receive(:companies).and_return([company])
        expect(controller).to receive(:log_company_access).with(user_profile, company, 'login')

        controller.send(:handle_no_company_selected)

        expect(session[:current_company_id]).to eq(company.id)
        expect(Current.company).to eq(company)
      end

      it 'redirects to company selection for multiple companies' do
        company2 = create(:company)
        allow(user_profile).to receive(:companies).and_return([company, company2])
        allow(controller).to receive_messages(params: { controller: 'test', action: 'index' },
                                              select_company_path: SELECT_COMPANY_PATH)

        expect(controller).to receive(:redirect_to).with(SELECT_COMPANY_PATH,
                                                         alert: 'Please select a company to proceed.')
        controller.send(:handle_no_company_selected)
      end

      it 'does not redirect when on sessions controller select_company_form' do
        company2 = create(:company)
        allow(user_profile).to receive(:companies).and_return([company, company2])
        allow(controller).to receive(:params).and_return({ controller: 'sessions', action: 'select_company_form' })

        expect(controller).not_to receive(:redirect_to)
        controller.send(:handle_no_company_selected)
      end

      it 'redirects to register when user has no companies' do
        allow(user_profile).to receive(:companies).and_return([])
        allow(controller).to receive(:register_path).and_return(REGISTER_PATH)
        allow(controller).to receive(:redirect_to)

        controller.send(:handle_no_company_selected)
        expect(controller).to have_received(:redirect_to).with(REGISTER_PATH,
                                                               alert: 'Please complete your company setup.')
      end
    end
  end

  describe 'missing coverage scenarios' do
    context 'company context edge cases' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'handles company context when Current.company already set' do
        allow(Current).to receive(:company).and_return(company)
        session[:current_company_id] = company.id

        get :index
        expect(response).to have_http_status(:ok)
      end

      it 'handles sessions controller with select_company_form action' do
        allow(controller).to receive(:params).and_return({ controller: 'sessions', action: 'select_company_form' })
        allow(user_profile).to receive(:companies).and_return([company, create(:company)])
        session[:current_company_id] = nil

        get :index
        expect(response).to have_http_status(:ok)
      end

      it 'handles sessions controller with set_company action' do
        allow(controller).to receive(:params).and_return({ controller: 'sessions', action: 'set_company' })
        allow(user_profile).to receive(:companies).and_return([company, create(:company)])
        session[:current_company_id] = nil

        get :index
        expect(response).to have_http_status(:ok)
      end
    end

    context 'error handling edge cases' do
      it 'handles record_invalid error when rescue_from is enabled' do
        # Temporarily enable the rescue_from for this test
        controller.class.rescue_from ActiveRecord::RecordInvalid, with: :record_invalid

        error = ActiveRecord::RecordInvalid.new(Company.new)
        error.record.errors.add(:name, 'cannot be blank')
        allow(controller).to receive(:index).and_raise(error)

        get :index
        expect(response).to have_http_status(:unprocessable_content)
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq('Operation failed')
      end
    end

    context 'pundit context edge cases' do
      it 'handles nil user_profile and company' do
        allow(Current).to receive_messages(user_profile: nil, company: nil)

        result = controller.send(:pundit_context)
        expect(result).to eq({ user_profile: nil, company: nil })
      end
    end

    context 'skip methods edge cases' do
      it 'handles rails_admin controller' do
        allow(controller).to receive(:params).and_return({ controller: 'rails_admin/companies' })
        expect(controller.send(:skip_pundit?)).to be_truthy
      end

      it 'handles admin controller' do
        allow(controller).to receive(:params).and_return({ controller: 'admin/users' })
        expect(controller.send(:skip_pundit?)).to be_truthy
      end

      it 'handles pages controller' do
        allow(controller).to receive(:params).and_return({ controller: 'pages' })
        expect(controller.send(:skip_pundit?)).to be_truthy
      end

      it 'handles companies controller for super admin' do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        allow(controller).to receive(:params).and_return({ controller: 'companies' })
        expect(controller.send(:skip_company_context?)).to be true
      end
    end

    context 'set_current_attributes method' do
      it 'sets all current attributes' do
        allow(request).to receive_messages(__id__: 12_345, user_agent: 'Test Agent', ip: '127.0.0.1')

        controller.send(:set_current_attributes)

        expect(Current.company).to eq(company)
        expect(Current.user_profile).to eq(user_profile)
        expect(Current.request_id).to eq(12_345)
        expect(Current.user_agent).to eq('Test Agent')
        expect(Current.ip_address).to eq('127.0.0.1')
      end
    end

    context 'skip_company_context_for_super_admin method' do
      it 'returns true for super admin' do
        allow(Current).to receive(:user_profile).and_return(super_admin)
        expect(controller.send(:skip_company_context_for_super_admin?)).to be true
      end

      it 'returns false for regular user' do
        expect(controller.send(:skip_company_context_for_super_admin?)).to be false
      end

      it 'returns false when user is nil' do
        allow(Current).to receive(:user_profile).and_return(nil)
        expect(controller.send(:skip_company_context_for_super_admin?)).to be_falsy
      end
    end

    context 'handle_unauthorized_error method' do
      it 'returns unauthorized status' do
        allow(controller).to receive(:head)
        controller.send(:handle_unauthorized_error)
        expect(controller).to have_received(:head).with(:unauthorized)
      end
    end

    context 'record_invalid method' do
      it 'renders error response' do
        error = ActiveRecord::RecordInvalid.new(Company.new)
        error.record.errors.add(:name, 'cannot be blank')

        allow(controller).to receive(:render)
        controller.send(:record_invalid, error)
        expect(controller).to have_received(:render).with(
          json: {
            status: 'error',
            message: 'Operation failed',
            errors: [error.message]
          },
          status: :unprocessable_content
        )
      end
    end

    context 'clear_company_session_and_redirect method' do
      it 'clears session and redirects' do
        session[:current_company_id] = company.id
        allow(Current).to receive(:company=)

        expect(controller).to receive(:redirect_to).with('/test', alert: 'Test message')
        controller.send(:clear_company_session_and_redirect, 'Test message', '/test')

        expect(session[:current_company_id]).to be_nil
      end
    end

    context 'set_company_context method coverage' do
      it 'sets Current.company when valid company found in session' do
        session[:current_company_id] = company.id
        allow(Current).to receive(:company).and_return(nil)
        allow(user_profile.companies).to receive(:find_by).with(id: company.id).and_return(company)
        allow(Current).to receive(:company=)

        controller.send(:set_company_context)

        expect(Current).to have_received(:company=).with(company)
      end
    end

    context 'handle_multiple_companies method coverage' do
      it 'sets current company when last accessed company exists' do
        company2 = create(:company)
        companies = [company, company2]
        access_log = double('access_log', company: company)

        allow(user_profile).to receive(:companies).and_return(companies)
        allow(CompanyAccessLog).to receive_message_chain(:joins, :where, :order, :first).and_return(access_log)
        allow(controller).to receive(:set_current_company)

        controller.send(:handle_multiple_companies, companies)

        expect(controller).to have_received(:set_current_company).with(company)
      end
    end
  end
end
