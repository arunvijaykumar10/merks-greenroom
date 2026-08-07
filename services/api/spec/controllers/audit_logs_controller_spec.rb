require 'rails_helper'

RSpec.describe AuditLogsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:audit_log) { create(:audit_log) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
  end

  describe '#index' do
    context 'when user is super admin' do
      before do
        user_profile.update(super_admin: true)
        user_profile.reload
        allow_any_instance_of(AuditLogPolicy).to receive(:index?).and_return(true)
        audit_log # Create audit log
      end

      it 'uses policy_scope, authorizes AuditLog and renders index' do
        get :index
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@audit_logs)).to be_present
      end
    end

    context 'when user is not super admin' do
      it 'denies access' do
        get :index
        expect(response).to have_http_status(:found)
      end
    end
  end

  describe '#show' do
    context 'when user is not super admin' do
      it 'denies access' do
        get :show, params: { id: audit_log.id }
        expect(response).to have_http_status(:found)
      end
    end

    context 'when audit log not found' do
      before do
        user_profile.update(super_admin: true)
        user_profile.reload
        allow_any_instance_of(AuditLogPolicy).to receive(:show?).and_return(true)
      end

      it RAISES_RECORD_NOT_FOUND do
        get :show, params: { id: 999_999 }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'private methods' do
    describe '#set_audit_log' do
      before do
        user_profile.update(super_admin: true)
        user_profile.reload
        allow_any_instance_of(AuditLogPolicy).to receive(:show?).and_return(true)
      end

      it 'sets @audit_log instance variable' do
        get :show, params: { id: audit_log.id }
        expect(controller.instance_variable_get(:@audit_log)).to eq(audit_log)
      end

      it 'returns error for invalid ID format' do
        get :show, params: { id: 'invalid_id' }
        expect(response).to have_http_status(:bad_request)
        expect(response.parsed_body).to eq({ 'status' => 'error', 'message' => 'Invalid ID' })
      end
    end
  end
end
