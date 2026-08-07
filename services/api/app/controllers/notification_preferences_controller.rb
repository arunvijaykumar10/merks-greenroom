class NotificationPreferencesController < ApplicationController
  def show
    @preference = current_user.notification_preference ||
                  current_user.build_notification_preference(settings: NotificationPreference.default_settings)
    authorize @preference
    render :show
  end

  def update
    @preference = current_user.notification_preference ||
                  current_user.build_notification_preference
    authorize @preference

    if @preference.update(settings: notification_params)
      render :show
    else
      @errors = @preference.errors.full_messages
      render :error, status: :unprocessable_content
    end
  end

  private

  def notification_params
    params.expect(
      settings: [reminders: [:payroll_run],
                 completion: [:payees_onboarded]]
    )
  end
end
