class EmailsController < ApplicationController
  allow_unauthenticated_access only: [:password_reset]
  skip_after_action :verify_authorized, only: [:password_reset]

  def password_reset
    user = UserProfile.find_by(email: params[:email])

    if user
      Mailer.password_reset_success_email(user).deliver_later
      render json: { status: 'success', message: 'Password reset successful' }
    else
      render json: { status: 'error', message: 'User not found' }, status: :not_found
    end
  rescue StandardError => e
    render json: { status: 'error', message: "Password reset failed: #{e.message}" }, status: :internal_server_error
  end
end
