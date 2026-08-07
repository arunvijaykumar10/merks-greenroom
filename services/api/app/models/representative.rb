class Representative < ApplicationRecord
  include Discard::Model

  belongs_to :internal_payee_engagement
  belongs_to :payee

  validates :internal_payee_engagement_id, uniqueness: { scope: %i[payee_id email], conditions: -> { kept } }
  validate :validate_representatives_count_limit
  validate :validate_single_authorization

  def mandatory_fields?
    email.present? &&
      representative_type.present? &&
      !authorized_to_act.nil? &&
      !check_authorization_received.nil? &&
      fee_rehearsal_percentage.present? &&
      fee_performance_percentage.present? &&
      payee.present?
  end

  private

  def validate_representatives_count_limit
    return unless internal_payee_engagement
    return if persisted? # Skip validation for updates

    return unless internal_payee_engagement.representatives.kept.count >= 10

    errors.add(:base, 'cannot exceed 10 representatives per engagement')
  end

  def validate_single_authorization
    return unless internal_payee_engagement && check_authorization_received

    authorized_reps = internal_payee_engagement.representatives.kept
                                               .where(check_authorization_received: true)
    authorized_count = persisted? ? authorized_reps.where.not(id: id).count : authorized_reps.count

    return unless authorized_count.positive?

    errors.add(:check_authorization_received, 'only one representative can have authorization received')
  end
end
