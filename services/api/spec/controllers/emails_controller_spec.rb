require 'rails_helper'

RSpec.describe EmailsController, type: :controller do
  describe 'POST #password_reset' do
    let(:user) { create(:user_profile) }

    context 'when user exists' do
      it 'sends password reset email and returns success' do
        expect(Mailer).to receive(:password_reset_success_email).with(user).and_return(double(deliver_later: true))

        post :password_reset, params: { email: user.email }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body).to eq({
                                             'status' => 'success',
                                             'message' => 'Password reset successful'
                                           })
      end
    end

    context 'when user does not exist' do
      it 'returns user not found error' do
        post :password_reset, params: { email: 'nonexistent@example.com' }

        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body).to eq({
                                             'status' => 'error',
                                             'message' => 'User not found'
                                           })
      end
    end

    context 'when email delivery fails' do
      it 'returns internal server error' do
        allow(UserProfile).to receive(:find_by).with(email: user.email).and_return(user)
        allow(Mailer).to receive(:password_reset_success_email).and_raise(StandardError.new('Email service down'))

        post :password_reset, params: { email: user.email }

        expect(response).to have_http_status(:internal_server_error)
        expect(response.parsed_body).to eq({
                                             'status' => 'error',
                                             'message' => 'Password reset failed: Email service down'
                                           })
      end
    end
  end
end
