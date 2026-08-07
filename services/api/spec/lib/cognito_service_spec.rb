require 'rails_helper'

RSpec.describe CognitoService do
  let(:user_pool_id) { 'test_pool_id' }
  let(:region) { 'us-east-1' }
  let(:credentials) { double('credentials') }
  let(:client) { double('cognito_client') }
  let(:service) { described_class.new(user_pool_id: user_pool_id, region: region, credentials: credentials) }

  before do
    allow(Aws::CognitoIdentityProvider::Client).to receive(:new).and_return(client)
  end

  describe '#initialize' do
    it 'sets instance variables and creates client' do
      expect(service.send(:user_pool_id)).to eq(user_pool_id)
      expect(service.send(:region)).to eq(region)
      expect(service.send(:client)).to eq(client)
    end
  end

  describe '#invite_user' do
    let(:username) { TEST_EMAIL }
    let(:attributes) { { email: TEST_EMAIL, name: TEST_USER_NAME } }
    let(:options) { { message_action: 'SUPPRESS' } }
    let(:payload_hash) do
      { user_pool_id: user_pool_id, username: username,
        user_attributes: [{ name: 'email', value: TEST_EMAIL }, { name: 'name', value: TEST_USER_NAME }] }
    end

    it 'creates user with mapped attributes' do
      expect(client).to receive(:admin_create_user).with(payload_hash, options)
      service.invite_user(username, attributes, options)
    end

    it 'works without options' do
      expect(client).to receive(:admin_create_user).with(payload_hash, {})
      service.invite_user(username, attributes)
    end
  end

  describe '#user_exists?' do
    let(:email) { TEST_EMAIL }

    it 'returns true when user exists' do
      response = double('response', users: [double('user')])
      expect(client).to receive(:list_users).with({
                                                    user_pool_id: user_pool_id,
                                                    filter: "email = \"#{email}\""
                                                  }).and_return(response)

      expect(service.user_exists?(email)).to be true
    end

    it 'returns false when no users found' do
      response = double('response', users: [])
      expect(client).to receive(:list_users).and_return(response)

      expect(service.user_exists?(email)).to be false
    end

    it 'returns false when exception occurs' do
      expect(client).to receive(:list_users).and_raise(StandardError)

      expect(service.user_exists?(email)).to be false
    end
  end

  describe '#get_sub_by_email' do
    let(:email) { TEST_EMAIL }
    let(:user_response) { double('user_response') }
    let(:user_attributes) do
      [double('attr1', name: 'email', value: email), double('attr2', name: 'sub', value: TEST_SUB)]
    end

    it 'returns sub value for given email' do
      allow(user_response).to receive(:user_attributes).and_return(user_attributes)
      expect(client).to receive(:admin_get_user).with({ user_pool_id: user_pool_id,
                                                        username: email }).and_return(user_response)

      result = service.get_sub_by_email(email)
      expect(result).to eq(TEST_SUB)
    end

    it 'finds sub attribute from user attributes' do
      sub_attr = double('sub_attr', name: 'sub', value: TEST_SUB)
      other_attr = double('other_attr', name: 'email', value: email)
      allow(user_response).to receive(:user_attributes).and_return([other_attr, sub_attr])
      allow(client).to receive(:admin_get_user).and_return(user_response)

      result = service.get_sub_by_email(email)
      expect(result).to eq(TEST_SUB)
    end
  end

  describe '#decode_token' do
    let(:token) { 'test.jwt.token' }
    let(:jwt_config) { { keys: [{ kid: 'test', kty: 'RSA' }] } }

    before do
      allow(service).to receive(:jwt_config).and_return(jwt_config)
    end

    it 'decodes JWT token with RS256 algorithm' do
      expect(JWT).to receive(:decode).with(token, nil, true, { jwks: jwt_config, algorithms: ['RS256'] })
      service.decode_token(token)
    end
  end

  describe '#get_email_from_sub' do
    let(:subject) { TEST_SUB }
    let(:user_pool_id_env) { 'env_pool_id' }

    before do
      allow(ENV).to receive(:[]).with('COGNITO_USER_POOL_ID').and_return(user_pool_id_env)
    end

    context 'when user is found' do
      let(:user) { double('user') }
      let(:attributes) { [double('attr', name: 'email', value: TEST_EMAIL)] }
      let(:response) { double('response', users: [user]) }

      it 'returns email for given subject' do
        allow(user).to receive(:attributes).and_return(attributes)
        expect(client).to receive(:list_users).with({
                                                      user_pool_id: user_pool_id_env,
                                                      filter: "sub = \"#{subject}\""
                                                    }).and_return(response)

        result = service.get_email_from_sub(subject)
        expect(result).to eq(TEST_EMAIL)
      end
    end

    context 'when user is not found' do
      let(:response) { double('response', users: []) }

      it 'logs warning and returns nil' do
        expect(client).to receive(:list_users).and_return(response)
        expect(Rails.logger).to receive(:warn).with("No Cognito user found with sub=#{subject}")

        result = service.get_email_from_sub(subject)
        expect(result).to be_nil
      end
    end

    context 'when user has no email attribute' do
      let(:user) { double('user') }
      let(:attributes) { [double('attr', name: 'name', value: TEST_USER_NAME)] }
      let(:response) { double('response', users: [user]) }

      it 'returns nil when email attribute not found' do
        allow(user).to receive(:attributes).and_return(attributes)
        expect(client).to receive(:list_users).and_return(response)

        result = service.get_email_from_sub(subject)
        expect(result).to be_nil
      end
    end
  end

  describe '#jwt_config' do
    let(:jwks_response) { double('response', body: '{"keys":[{"kid":"test"}]}') }
    let(:expected_config) { { keys: [{ kid: 'test' }] } }

    it 'fetches and parses JWKS configuration' do
      expect(Faraday).to receive(:get).with("https://cognito-idp.#{region}.amazonaws.com/#{user_pool_id}/.well-known/jwks.json").and_return(jwks_response)

      result = service.jwt_config
      expect(result).to eq(expected_config)
    end

    it 'memoizes the configuration' do
      expect(Faraday).to receive(:get).once.and_return(jwks_response)

      service.jwt_config
      service.jwt_config
    end
  end

  describe 'private methods' do
    it 'has private attr_readers' do
      expect(service.send(:client)).to eq(client)
      expect(service.send(:user_pool_id)).to eq(user_pool_id)
      expect(service.send(:region)).to eq(region)
    end
  end
end
