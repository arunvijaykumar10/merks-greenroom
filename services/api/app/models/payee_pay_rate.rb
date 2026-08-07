class PayeePayRate < ApplicationRecord
  include Discard::Model

  belongs_to :internal_payee_engagement
  enum :classification, { default: 'default', other: 'other' }

  validates :classification, inclusion: { in: classifications.keys }

  validate :single_default_per_engagement, if: :default?
  validate :validate_pay_rates_count_limit
  validate :unique_pay_rate_combination
  before_save :calculate_hourly_rate

  scope :effective_on, ->(date) { where('effective_start_date IS NULL OR effective_start_date <= ?', date) }
  scope :current_for_date, ->(date) { effective_on(date).order(effective_start_date: :desc) }
  scope :active_records, -> { where.not(effective_start_date: nil).where(effective_end_date: nil) }

  def mandatory_fields?
    required_fields = amount.present? && period.present? && earning_code.present?
    required_fields && (internal_payee_engagement.payee.payable.company.has_class_codes? ? cost_code.present? : true)
  end

  def calculate_hourly_rate!
    calculate_hourly_rate
    save! if changed?
  end

  private

  def calculate_hourly_rate
    return unless amount && period

    self.hourly_rate = case period
                       when 'hour', 'hourly' then amount
                       when 'week', 'weekly', 'Weekly' then amount / 40.0
                       when 'biweek', 'biweekly' then amount / 80.0
                       when 'month', 'monthly' then amount / 173.33
                       else amount
                       end
  end

  def single_default_per_engagement
    return unless internal_payee_engagement
    return if internal_payee_engagement.payee.payable.company.union_transition_status == 'pending'

    # load all non-discarded defaults for this engagement into Ruby array
    defaults = internal_payee_engagement.payee_pay_rates.kept.default.to_a

    # remove self from the list if it's present in-memory or by id
    defaults.reject! do |pp|
      # same object instance (built via association), OR
      # same persisted id (update case)
      pp.equal?(self) || (pp.id.present? && id.present? && pp.id == id)
    end

    return unless defaults.any?

    errors.add(:classification, 'already has a default pay rate for this engagement')
  end

  def validate_pay_rates_count_limit
    return unless internal_payee_engagement
    return if persisted? # Skip validation for updates

    return unless internal_payee_engagement.payee_pay_rates.kept.count >= 10

    errors.add(:base, 'cannot exceed 10 pay rates per engagement')
  end

  def unique_pay_rate_combination
    return unless internal_payee_engagement && amount && period && earning_code

    existing = internal_payee_engagement.payee_pay_rates.kept
                                        .where(amount: amount, period: period, earning_code: earning_code, cost_code: cost_code)
    existing = existing.where.not(id: id) if persisted?

    return unless existing.exists?

    errors.add(:base, 'pay rate combination already exists for this engagement')
  end
end
