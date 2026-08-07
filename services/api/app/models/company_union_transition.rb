# frozen_string_literal: true

class CompanyUnionTransition < ApplicationRecord
  include Discard::Model

  belongs_to :company

  # Validations
  validates :status, presence: true, inclusion: { in: %w[pending complete stable] }
  validates :target_union, inclusion: { in: [true, false] }
  validates :effective_start_date, presence: true
  validate :effective_dates_order

  # Scopes
  scope :pending, -> { kept.where(status: 'pending') }
  scope :complete, -> { kept.where(status: 'complete') }
  scope :stable, -> { kept.where(status: 'stable') }
  scope :active, -> { kept.where(status: %w[pending complete]) }
  scope :for_company, ->(company_id) { where(company_id: company_id) }

  # Status predicates
  def pending? = status == 'pending'
  def complete? = status == 'complete'
  def stable? = status == 'stable'

  # Direction predicates
  def transitioning_to_union? = target_union == true
  def transitioning_to_non_union? = target_union == false

  # Mark transition as complete (all acknowledgments received)
  def mark_complete!
    update!(status: 'complete')
  end

  # Finalize transition as stable and discard it
  def finalize!
    transaction do
      update!(
        status: 'stable',
        completed_at: Time.current,
        effective_end_date: Date.current
      )
      discard!
    end
  end

  # Backward compatibility alias
  alias complete! finalize!

  # Check if transition is currently effective based on dates
  def currently_effective?
    return false unless effective_start_date && effective_end_date

    today = Date.current
    today.between?(effective_start_date, effective_end_date)
  end

  # Check if a given date falls within the transition period
  def covers_date?(date)
    return false unless effective_start_date && effective_end_date

    date.between?(effective_start_date, effective_end_date)
  end

  private

  def effective_dates_order
    return unless effective_start_date && effective_end_date

    return unless effective_end_date < effective_start_date

    errors.add(:effective_end_date, 'must be on or after effective start date')
  end
end
