class PayeeAdjustment < ApplicationRecord
  include Discard::Model

  belongs_to :internal_payee_engagement

  validate :validate_payee_type
  before_save :clear_allowance_fields

  scope :effective_on, ->(date) { where('effective_start_date IS NULL OR effective_start_date <= ?', date) }
  scope :current_for_date, ->(date) { effective_on(date).order(effective_start_date: :desc) }
  scope :active_records, -> { where.not(effective_start_date: nil).where(effective_end_date: nil) }

  def mandatory_fields?
    required_fields = adjustment_type.present? &&
                      amount.present? &&
                      frequency.present? &&
                      category.present?

    return required_fields if adjustment_type != 'allowance'

    required_fields && (internal_payee_engagement.payee.payable.company.has_class_codes? ? cost_code.present? : true)
  end

  private

  def validate_payee_type
    return if internal_payee_engagement&.payee&.payee_type&.in?(%w[employee loanout])

    errors.add(:base, 'PayeeAdjustment is only allowed for employees or loanouts')
  end

  def clear_allowance_fields
    return if adjustment_type == 'allowance'

    self.cost_code = nil
  end
end
