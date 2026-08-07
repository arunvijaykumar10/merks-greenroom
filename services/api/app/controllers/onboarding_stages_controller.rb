class OnboardingStagesController < ApplicationController
  include SecureParams

  before_action :set_stageable
  before_action :set_stage, only: %i[show update skip]

  def index
    @stages = @stageable.onboarding_stages.includes(:updated_by)
    authorize @stages.first || OnboardingStage.new(stageable: @stageable)
    render json: @stages, only: %i[id stage_key status created_at updated_at]
  end

  def show
    authorize @stage
    render json: @stage, only: %i[id stage_key status created_at updated_at]
  end

  def update
    authorize @stage

    if params[:action_type] == 'complete'
      @stage.mark_completed!(Current.user_profile)
      render json: { status: 'success', message: 'Stage marked as completed' }
    else
      render json: { status: 'error', message: 'Invalid action' }, status: :unprocessable_content
    end
  end

  def skip
    authorize @stage

    @stage.mark_skipped!(Current.user_profile)
    render json: { status: 'success', message: 'Stage skipped' }
  end

  private

  def set_stageable
    if params[:company_id]
      id = validate_and_convert_id(:company_id)
      return unless id

      @stageable = Company.find(id)
    elsif params[:payee_id]
      id = validate_and_convert_id(:payee_id)
      return unless id

      @stageable = Payee.find(id)
    else
      render json: { status: 'error', message: 'Invalid stageable' }, status: :bad_request
    end
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Record not found' }, status: :not_found
  end

  def set_stage
    if params[:id]
      id = validate_and_convert_id(:id)
      return unless id

      @stage = @stageable.onboarding_stages.find(id)
    elsif params[:stage_key]
      @stage = @stageable.onboarding_stages.find_by(stage_key: params[:stage_key]) ||
               @stageable.onboarding_stages.build(stage_key: params[:stage_key])
      Rails.logger.debug { "Found/built stage: #{sanitize_for_log(@stage&.id.to_s)}" }
    end
  rescue ActiveRecord::RecordNotFound
    render json: { status: 'error', message: 'Stage not found' }, status: :not_found
  rescue StandardError => e
    Rails.logger.error "Error in set_stage: #{sanitize_for_log(e.message)}"
    raise e
  end
end
