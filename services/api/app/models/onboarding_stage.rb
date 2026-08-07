class OnboardingStage < ApplicationRecord
  include Discard::Model

  # Constants
  STATUSES = %w[not_started partially_completed completed skipped].freeze

  # Associations
  belongs_to :stageable, polymorphic: true
  belongs_to :updated_by, class_name: 'UserProfile', optional: true

  # Validations
  validates :stage_key, presence: true
  validates :status, inclusion: { in: STATUSES }
  validates :stage_key, uniqueness: { scope: %i[stageable_type stageable_id] }

  # Callbacks
  before_save :set_timestamps

  # Instance methods
  def completed?
    status == 'completed'
  end

  def skipped?
    status == 'skipped'
  end

  def partially_completed?
    status == 'partially_completed'
  end

  def mark_completed!(user_profile = nil)
    update!(
      status: 'completed',
      completed_at: Time.current,
      skipped_at: nil,
      updated_by: user_profile
    )
  end

  def mark_skipped!(user_profile = nil)
    update!(
      status: 'skipped',
      skipped_at: Time.current,
      completed_at: nil,
      updated_by: user_profile
    )
  end

  private

  def set_timestamps
    case status
    when 'completed'
      self.completed_at = Time.current if completed_at.blank?
      self.skipped_at = nil
    when 'skipped'
      self.skipped_at = Time.current if skipped_at.blank?
      self.completed_at = nil
    when 'partially_completed'
      self.completed_at = nil
      self.skipped_at = nil
    else
      # Default case - no timestamp changes needed
    end
  end
end
