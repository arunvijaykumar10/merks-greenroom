require 'rails_helper'

RSpec.describe ApplicationCable::Connection, type: :channel do
  let(:user_profile) { create(:user_profile) }
  let(:user_credential) { create(:user_credential, user_profile: user_profile) }

  describe '#connect' do
    context 'with valid token' do
      it 'successfully connects' do
        allow(Rails.application.config.cognito).to receive(:decode_token).and_return([{ 'sub' => user_credential.subject }])
        allow(Rails.application.config.cognito).to receive(:get_email_from_sub).with(user_credential.subject).and_return(user_profile.email)
        connect CABLE_URL, headers: { 'Authorization' => 'Bearer valid_token' }
        expect(connection.current_user).to eq(user_profile)
      end
    end

    context 'with invalid token' do
      it 'rejects connection' do
        allow(Rails.application.config.cognito).to receive(:decode_token).and_raise(StandardError)
        expect { connect CABLE_URL, headers: { 'Authorization' => 'Bearer invalid_token' } }.to have_rejected_connection
      end
    end

    context 'without token' do
      it 'rejects connection' do
        expect { connect CABLE_URL }.to have_rejected_connection
      end
    end
  end
end
