class EmailLogsController < ApplicationController
  include SecureParams

  before_action :set_payee
  before_action :set_email_log, only: %i[show revoke]

  def index
    @email_logs = @payee.email_logs.recent
    render json: @email_logs
  end

  def show
    render json: @email_log
  end

  def revoke
    result = EmailRevocationService.revoke_email(@email_log.id)

    if result[:success]
      render json: { message: result[:message] }
    else
      render json: { error: result[:error] }, status: :unprocessable_content
    end
  end

  private

  def set_payee
    # Validate payee_id parameter to prevent sensitive information leak
    raise ActionController::BadRequest, 'Invalid payee ID format' unless /\A\d+\z/.match?(params[:payee_id])

    @payee = policy_scope(Payee).find(params[:payee_id].to_i)
    authorize @payee, :show?
  end

  def set_email_log
    id = validate_and_convert_id(:id)
    return unless id

    @email_log = @payee.email_logs.find(id)
  end
end
