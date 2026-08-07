class PayeeChildTrustConfig < ApplicationRecord
  belongs_to :internal_payee_engagement
  has_one :payment_config, as: :paymentable, dependent: :destroy

  validates :trust_percentage, presence: true, numericality: { greater_than: 0, less_than_or_equal_to: 100 },
                               if: :trust_data_present?
  validate :only_for_employee_or_contractor, if: :trust_data_present?
  validate :only_for_minors, if: :trust_data_present?
  validate :minimum_percentage_for_minors, if: :trust_data_present?

  def mandatory_fields?
    trust_percentage.present?
  end

  private

  def only_for_employee_or_contractor
    return unless internal_payee_engagement

    return if internal_payee_engagement.payee.employee? || internal_payee_engagement.payee.contractor?

    errors.add(:base, 'Child trust is only allowed for employees or contractors')
  end

  def only_for_minors
    return unless internal_payee_engagement&.payee&.payable_type == 'UserProfile'

    user_profile = internal_payee_engagement.payee.payable
    return if user_profile.minor?

    errors.add(:base, 'Child trust is only allowed for minor payees under 18 years old')
  end

  def minimum_percentage_for_minors
    return unless trust_percentage && minor?

    return unless trust_percentage < 15

    errors.add(:trust_percentage, 'must be at least 15% for minors')
  end

  def minor?
    return false unless internal_payee_engagement&.payee&.payable_type == 'UserProfile'

    internal_payee_engagement.payee.payable.minor?
  end

  def trust_data_present?
    trust_percentage.present? || trust_name.present? || beneficiary_name.present?
  end
end
