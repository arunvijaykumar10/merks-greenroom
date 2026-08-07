require 'rails_helper'

RSpec.describe NotificationPreferencesController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:notification_preference) { double('NotificationPreference', user_profile: user_profile) }

  before do
    allow(controller).to receive(:current_user).and_return(user_profile)
    allow(controller).to receive(:authenticate_user)
    allow(controller).to receive(:verify_authorized)
  end

  describe '#show' do
    context 'when user has existing notification preference' do
      before do
        allow(user_profile).to receive(:notification_preference).and_return(notification_preference)
      end

      it 'authorizes and renders existing preference' do
        expect(controller).to receive(:authorize).with(notification_preference)

        get :show

        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@preference)).to eq(notification_preference)
      end
    end

    context 'when user has no notification preference' do
      let(:new_preference) { double('NotificationPreference') }

      before do
        allow(user_profile).to receive_messages(notification_preference: nil,
                                                build_notification_preference: new_preference)
        allow(NotificationPreference).to receive(:default_settings).and_return({ default: true })
      end

      it 'builds new preference with default settings' do
        expect(controller).to receive(:authorize).with(new_preference)
        expect(user_profile).to receive(:build_notification_preference).with(settings: { default: true })

        get :show

        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@preference)).to eq(new_preference)
      end
    end
  end

  describe '#update' do
    let(:valid_params) do
      {
        settings: {
          reminders: { payroll_run: true },
          completion: { payees_onboarded: false }
        }
      }
    end

    context 'when user has existing notification preference' do
      before do
        allow(user_profile).to receive(:notification_preference).and_return(notification_preference)
      end

      it 'updates existing preference successfully' do
        expect(controller).to receive(:authorize).with(notification_preference)
        expect(notification_preference).to receive(:update).with(settings: kind_of(ActionController::Parameters)).and_return(true)

        put :update, params: valid_params

        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@preference)).to eq(notification_preference)
      end

      it 'renders error when update fails' do
        expect(controller).to receive(:authorize).with(notification_preference)
        expect(notification_preference).to receive(:update).with(settings: kind_of(ActionController::Parameters)).and_return(false)
        expect(notification_preference).to receive_message_chain(:errors,
                                                                 :full_messages).and_return(['Update failed'])

        put :update, params: valid_params

        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq(['Update failed'])
      end
    end

    context 'when user has no notification preference' do
      let(:new_preference) { double('NotificationPreference') }

      before do
        allow(user_profile).to receive_messages(notification_preference: nil,
                                                build_notification_preference: new_preference)
      end

      it 'builds and updates new preference' do
        expect(controller).to receive(:authorize).with(new_preference)
        expect(new_preference).to receive(:update).with(settings: kind_of(ActionController::Parameters)).and_return(true)

        put :update, params: valid_params

        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@preference)).to eq(new_preference)
      end
    end
  end

  describe 'private methods' do
    describe '#notification_params' do
      let(:params_hash) do
        {
          settings: {
            reminders: { payroll_run: true },
            completion: { payees_onboarded: false },
            unauthorized_param: 'should_be_filtered'
          }
        }
      end

      it 'permits only allowed parameters' do
        allow(controller).to receive(:params).and_return(ActionController::Parameters.new(params_hash))

        result = controller.send(:notification_params)

        expect(result.to_h).to eq({
                                    'reminders' => { 'payroll_run' => true },
                                    'completion' => { 'payees_onboarded' => false }
                                  })
      end
    end
  end
end
