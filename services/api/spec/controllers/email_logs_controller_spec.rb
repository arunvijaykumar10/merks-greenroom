require 'rails_helper'

RSpec.describe EmailLogsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:email_log) { create_email_log(payee: payee, status: :sent) }

  def create_email_log(attributes = {})
    EmailLog.create!({
      recipient_email: 'test@example.com',
      subject: 'Test Email Subject',
      message_id: SecureRandom.uuid,
      status: :pending
    }.merge(attributes))
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive_messages(authorize: true, verify_authorized: true, verify_policy_scoped: true)

    # Mock EmailRevocationService for revoke action tests
    allow(EmailRevocationService).to receive(:revoke_email).and_return({ success: true,
                                                                         message: 'Email revoked successfully' })
  end

  describe 'GET #index' do
    context 'when request is valid' do
      it 'returns email logs for the payee' do
        email_log # create the email log
        get :index, params: { payee_id: payee.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response).to be_an(Array)
        expect(json_response.first['id']).to eq(email_log.id)
      end

      it 'returns empty array when payee has no email logs' do
        get :index, params: { payee_id: payee.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response).to eq([])
      end
    end

    context 'when payee is not found' do
      it 'returns not found when payee is not found' do
        get :index, params: { payee_id: 999_999 }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'GET #show' do
    context 'when email log exists' do
      it 'returns the specific email log' do
        get :show, params: { payee_id: payee.id, id: email_log.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['id']).to eq(email_log.id)
        expect(json_response['subject']).to eq(email_log.subject)
      end
    end

    context 'when handling errors' do
      it 'returns 404 when payee is not found' do
        get :show, params: { payee_id: 999_999, id: email_log.id }
        expect(response).to have_http_status(:not_found)
      end

      it 'returns 404 when email log is not found' do
        get :show, params: { payee_id: payee.id, id: 999_999 }
        expect(response).to have_http_status(:not_found)
      end

      it 'returns 404 when email log belongs to different payee' do
        other_user = create(:user_profile, email: 'other@example.com')
        other_member = create(:company_member, profile: other_user, company: company, access_role: admin_role)
        other_payee = create(:payee, :employee, payable: other_member)
        other_email_log = create_email_log(payee: other_payee)

        get :show, params: { payee_id: payee.id, id: other_email_log.id }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'POST #revoke' do
    context 'when revocation succeeds' do
      it 'successfully revokes an email' do
        post :revoke, params: { payee_id: payee.id, id: email_log.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['message']).to eq('Email revoked successfully')
        expect(EmailRevocationService).to have_received(:revoke_email).with(email_log.id)
      end
    end

    context 'when revocation fails' do
      it 'returns error when revocation fails' do
        allow(EmailRevocationService).to receive(:revoke_email).and_return({ success: false,
                                                                             error: 'Email cannot be revoked' })

        post :revoke, params: { payee_id: payee.id, id: email_log.id }

        expect(response).to have_http_status(:unprocessable_content)
        json_response = response.parsed_body
        expect(json_response['error']).to eq('Email cannot be revoked')
      end

      it 'returns 404 when payee is not found' do
        post :revoke, params: { payee_id: 999_999, id: email_log.id }
        expect(response).to have_http_status(:not_found)
      end

      it 'returns 404 when email log is not found' do
        post :revoke, params: { payee_id: payee.id, id: 999_999 }
        expect(response).to have_http_status(:not_found)
      end

      it 'returns 404 when email log belongs to different payee' do
        other_user = create(:user_profile, email: 'another@example.com')
        other_member = create(:company_member, profile: other_user, company: company, access_role: admin_role)
        other_payee = create(:payee, :employee, payable: other_member)
        other_email_log = create_email_log(payee: other_payee)

        post :revoke, params: { payee_id: payee.id, id: other_email_log.id }
        expect(response).to have_http_status(:not_found)
      end
    end
  end
end
