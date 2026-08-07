require 'rails_helper'

RSpec.describe NotificationsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:notification) { create(:notification, user_profile: user_profile) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    allow(controller).to receive_messages(authenticate_user: true, set_company_context: true,
                                          current_user: user_profile)
  end

  describe '#index' do
    it 'returns notifications' do
      expect(controller).to receive(:policy_scope).and_call_original
      expect(controller).to receive(:authorize).and_call_original
      get :index
      expect(response).to have_http_status(:ok)
    end
  end

  describe '#mark_as_read' do
    it 'marks notification as read' do
      expect(controller).to receive(:authorize).with(notification).and_call_original
      put :mark_as_read, params: { id: notification.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe '#mark_all_as_read' do
    it 'marks all notifications as read' do
      expect(controller).to receive(:authorize).and_call_original
      put :mark_all_as_read
      expect(response).to have_http_status(:ok)
    end
  end
end
