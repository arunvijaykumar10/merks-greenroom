module OnboardingStageable
  extend ActiveSupport::Concern

  included do
    has_many :onboarding_stages, as: :stageable, dependent: :destroy
  end

  # Instance methods
  def stage_completed?(key)
    onboarding_stages.exists?(stage_key: key, status: 'completed')
  end

  def stage_skipped?(key)
    onboarding_stages.exists?(stage_key: key, status: 'skipped')
  end

  def stage_pending?(key)
    onboarding_stages.exists?(stage_key: key, status: 'partially_completed')
  end

  def mark_stage_completed(stage_key, user_profile = nil)
    onboarding_stages.find_or_create_by(stage_key: stage_key) do |stage|
      stage.status = 'completed'
      stage.completed_at = Time.current
      stage.updated_by = user_profile
    end
  end

  def mark_stage_skipped(stage_key, user_profile = nil)
    onboarding_stages.find_or_create_by(stage_key: stage_key) do |stage|
      stage.status = 'skipped'
      stage.skipped_at = Time.current
      stage.updated_by = user_profile
    end
  end

  def get_stage_status(stage_key)
    stage = onboarding_stages.find_by(stage_key: stage_key)
    stage&.status || 'pending'
  end

  def completed_stages
    onboarding_stages.completed.pluck(:stage_key)
  end

  def skipped_stages
    onboarding_stages.skipped.pluck(:stage_key)
  end

  def pending_stages
    onboarding_stages.pending.pluck(:stage_key)
  end
end
