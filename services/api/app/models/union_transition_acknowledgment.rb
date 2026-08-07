class UnionTransitionAcknowledgment < ApplicationRecord
  belongs_to :company
  belongs_to :payee
  belongs_to :acknowledged_by, class_name: 'UserProfile', optional: true

  attribute :acknowledged, :json, default: -> { { 'union' => false, 'pay_rate' => false, 'increment' => false } }
  before_create :set_default_acknowledgments
  after_update :check_company_transition_completion

  def acknowledge!(user, acknowledgment_type)
    acknowledged[acknowledgment_type.to_s] = true

    if all_acknowledged?
      self.acknowledged_by = user
      self.acknowledged_at = Time.current
    end

    save!
  end

  def all_acknowledged?
    acknowledged['union'] && acknowledged['pay_rate'] && acknowledged['increment']
  end

  private

  def set_default_acknowledgments
    engagement = payee.internal_payee_engagement

    # Set union to true if no union config exists
    acknowledged['union'] = true if engagement&.payee_union_config.blank?

    # Set pay_rate to true if no pay rates exist
    acknowledged['pay_rate'] = true if engagement&.payee_pay_rates&.kept&.empty?

    # Set increment to true if no adjustments exist
    acknowledged['increment'] = true if engagement&.payee_adjustments&.kept&.empty?
  end

  def check_company_transition_completion
    return unless company.union_transition_status == 'pending'
    return unless company.union_transition_acknowledgments.all?(&:all_acknowledged?)

    # Mark the active union transition as complete
    company.active_union_transition&.mark_complete!
  end
end
