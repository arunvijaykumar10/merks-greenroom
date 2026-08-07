require 'rails_helper'

RSpec.describe Authentication, type: :controller do
  controller(ApplicationController) do
    include described_class

    def index
      render json: { message: 'success' }
    end

    def show
      render json: { message: 'show' }
    end
  end

  let(:user_profile) { create(:user_profile) }
  let(:cognito_service) { double('CognitoService') }
  let(:valid_token) { 'valid.jwt.token' }
  let(:subject_id) { 'cognito-subject-123' }
  let(:decoded_token) { [{ 'sub' => subject_id }] }

  before do
    routes.draw do
      get 'index' => 'anonymous#index'
      get 'show' => 'anonymous#show'
    end

    allow(Rails.application.config).to receive(:cognito).and_return(cognito_service)
    Current.user_profile = nil
  end

  describe 'included behavior' do
    it 'sets up before_action for require_authentication' do
      expect(controller.class._process_action_callbacks.map(&:filter)).to include(:require_authentication)
    end

    it 'adds authenticated? as helper method' do
      expect(controller.class._helper_methods).to include(:authenticated?)
    end
  end

  describe '.allow_unauthenticated_access' do
    controller(ApplicationController) do
      allow_unauthenticated_access only: [:show]
      skip_after_action :verify_authorized
      skip_after_action :verify_policy_scoped

      def index
        render json: { message: 'index' }
      end

      def show
        render json: { message: 'show' }
      end
    end

    before do
      routes.draw do
        get 'index' => ANONYMOUS_INDEX_ROUTE
        get 'show' => 'anonymous#show'
      end
    end

    it 'skips authentication for specified actions' do
      get :show
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body['message']).to eq('show')
    end

    it 'still requires authentication for other actions' do
      get :index
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe '#authenticated?' do
    context 'when Current.user_profile is present' do
      before { Current.user_profile = user_profile }

      it 'returns true' do
        expect(controller.send(:authenticated?)).to be true
      end
    end

    context 'when Current.user_profile is nil' do
      before { Current.user_profile = nil }

      it 'returns false' do
        expect(controller.send(:authenticated?)).to be false
      end
    end
  end

  describe '#require_authentication' do
    it 'calls authenticate_user' do
      expect(controller).to receive(:authenticate_user)
      controller.send(:require_authentication)
    end
  end

  describe '#authenticate_user' do
    context 'when Current.user_profile is already set' do
      before { Current.user_profile = user_profile }

      it 'returns early without further authentication' do
        expect(controller).not_to receive(:request_authentication)
        controller.send(:authenticate_user)
      end
    end

    context 'when session email exists and user found' do
      before do
        session[:email] = user_profile.email
        allow(UserProfile).to receive(:find_by).with(email: user_profile.email, active: true).and_return(user_profile)
      end

      it 'sets Current.user_profile from session' do
        controller.send(:authenticate_user)
        expect(Current.user_profile).to eq(user_profile)
      end
    end

    context 'when session email exists but user not found' do
      before do
        session[:email] = 'nonexistent@example.com'
        allow(UserProfile).to receive(:find_by).with(email: 'nonexistent@example.com', active: true).and_return(nil)
      end

      context 'and no Authorization header' do
        it REQUESTS_AUTHENTICATION_MESSAGE do
          expect(controller).to receive(:request_authentication)
          controller.send(:authenticate_user)
        end
      end

      context 'and Authorization header present with valid token' do
        before do
          request.headers['Authorization'] = "Bearer #{valid_token}"
          allow(controller).to receive(:parse_subject_from_auth_header).and_return(subject_id)
          allow(cognito_service).to receive(:get_email_from_sub).with(subject_id).and_return(user_profile.email)
          allow(UserProfile).to receive(:find_by).with(email: user_profile.email, active: true).and_return(user_profile)
        end

        it 'authenticates via token and sets Current.user_profile' do
          controller.send(:authenticate_user)
          expect(Current.user_profile).to eq(user_profile)
        end
      end
    end

    context 'when no session email but Authorization header present' do
      before do
        request.headers['Authorization'] = "Bearer #{valid_token}"
        allow(controller).to receive(:parse_subject_from_auth_header).and_return(subject_id)
        allow(cognito_service).to receive(:get_email_from_sub).with(subject_id).and_return(user_profile.email)
        allow(UserProfile).to receive(:find_by).with(email: user_profile.email, active: true).and_return(user_profile)
      end

      it 'authenticates via token' do
        controller.send(:authenticate_user)
        expect(Current.user_profile).to eq(user_profile)
      end
    end

    context 'when token authentication fails' do
      before do
        request.headers['Authorization'] = 'Bearer invalid_token'
        allow(controller).to receive(:parse_subject_from_auth_header).and_raise(UnauthorizedError.new)
        allow(Rails.logger).to receive(:error)
      end

      it 'logs error and requests authentication' do
        expect(Rails.logger).to receive(:error).with('Token authentication failed: UnauthorizedError')
        expect(controller).to receive(:request_authentication)
        controller.send(:authenticate_user)
      end
    end

    context 'when token authentication returns no user' do
      before do
        request.headers['Authorization'] = "Bearer #{valid_token}"
        allow(controller).to receive(:parse_subject_from_auth_header).and_return(subject_id)
        allow(cognito_service).to receive(:get_email_from_sub).with(subject_id).and_return('unknown@example.com')
        allow(UserProfile).to receive(:find_by).with(email: 'unknown@example.com', active: true).and_return(nil)
      end

      it REQUESTS_AUTHENTICATION_MESSAGE do
        expect(controller).to receive(:request_authentication)
        controller.send(:authenticate_user)
      end
    end

    context 'when no authentication methods available' do
      it REQUESTS_AUTHENTICATION_MESSAGE do
        expect(controller).to receive(:request_authentication)
        controller.send(:authenticate_user)
      end
    end
  end

  describe '#parse_subject_from_auth_header' do
    context 'with valid Authorization header and token' do
      before do
        request.headers['Authorization'] = "Bearer #{valid_token}"
        allow(cognito_service).to receive(:decode_token).with(valid_token).and_return(decoded_token)
      end

      it 'returns the subject from decoded token' do
        result = controller.send(:parse_subject_from_auth_header)
        expect(result).to eq(subject_id)
      end
    end

    context 'with malformed Authorization header' do
      before do
        request.headers['Authorization'] = 'InvalidFormat'
        allow(cognito_service).to receive(:decode_token).with('InvalidFormat').and_raise(UnauthorizedError)
      end

      it 'raises UnauthorizedError for no token' do
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end
    end

    context 'with blank token' do
      before do
        request.headers['Authorization'] = 'Bearer'
        allow(cognito_service).to receive(:decode_token).and_raise(UnauthorizedError)
      end

      it 'raises UnauthorizedError for blank token' do
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end
    end

    context 'with no Authorization header' do
      it 'raises UnauthorizedError' do
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end
    end

    context 'with invalid token' do
      before do
        request.headers['Authorization'] = 'Bearer invalid_token'
        allow(cognito_service).to receive(:decode_token).with('invalid_token').and_return(nil)
      end

      it 'raises UnauthorizedError for invalid token' do
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end
    end

    context 'with empty decoded token' do
      before do
        request.headers['Authorization'] = "Bearer #{valid_token}"
        allow(cognito_service).to receive(:decode_token).with(valid_token).and_return([])
      end

      it 'raises UnauthorizedError for invalid token' do
        expect { controller.send(:parse_subject_from_auth_header) }.to raise_error(UnauthorizedError)
      end
    end
  end

  describe '#request_authentication' do
    it 'renders unauthorized JSON response' do
      get :index
      expect(response).to have_http_status(:unauthorized)
      expect(response.parsed_body).to eq({
                                           'status' => 'error',
                                           'message' => 'Authentication required'
                                         })
    end
  end

  describe '#after_authentication_url' do
    context 'when return_to_after_authenticating is set in session' do
      let(:return_url) { 'http://example.com/return' }

      before { session[:return_to_after_authenticating] = return_url }

      it 'returns and deletes the return URL from session' do
        result = controller.send(:after_authentication_url)
        expect(result).to eq(return_url)
        expect(session[:return_to_after_authenticating]).to be_nil
      end
    end

    context 'when return_to_after_authenticating is not set' do
      it 'returns root_url' do
        controller.define_singleton_method(:root_url) { 'http://example.com/' }
        result = controller.send(:after_authentication_url)
        expect(result).to eq('http://example.com/')
      end
    end
  end

  describe '#current_user' do
    before { Current.user_profile = user_profile }

    it 'returns Current.user_profile' do
      expect(controller.send(:current_user)).to eq(user_profile)
    end
  end

  describe '#current_company' do
    let(:company) { double('Company') }

    before { Current.company = company }

    it 'returns Current.company' do
      expect(controller.send(:current_company)).to eq(company)
    end
  end

  describe 'integration tests' do
    controller(ApplicationController) do
      skip_before_action :set_company_context
      skip_after_action :verify_authorized
      skip_after_action :verify_policy_scoped

      def index
        render json: { message: 'success' }
      end
    end

    before do
      routes.draw do
        get 'index' => ANONYMOUS_INDEX_ROUTE
      end
    end

    context 'when making authenticated request' do
      before do
        Current.user_profile = user_profile
        allow(controller).to receive(:authenticate_user)
      end

      it 'allows access to protected action' do
        get :index
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['message']).to eq('success')
      end
    end

    context 'when making unauthenticated request' do
      it 'blocks access and returns unauthorized' do
        get :index
        expect(response).to have_http_status(:unauthorized)
        expect(response.parsed_body).to eq({
                                             'status' => 'error',
                                             'message' => 'Authentication required'
                                           })
      end
    end
  end
end
