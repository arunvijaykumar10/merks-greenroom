class InternalPayeeEngagement < ApplicationRecord
  include Discard::Model

  belongs_to :payee

  has_one :payee_union_config
  has_one :union, through: :payee_union_config
  has_many :representatives
  has_many :payee_pay_rates
  has_many :payee_adjustments
  has_one :payee_child_trust_config

  validate :validate_payee_adjustments_count, unless: :discarded?
  validate :validate_payee_type

  def mandatory_fields?
    union_config_valid? && pay_rates_valid? && representatives_valid? && adjustments_valid?
  end

  def union_config_valid?
    payee_union_config&.mandatory_fields? || false
  end

  def pay_rates_valid?
    payee_pay_rates.exists? && payee_pay_rates.all?(&:mandatory_fields?)
  end

  def representatives_valid?
    representatives.empty? || representatives.kept.all?(&:mandatory_fields?)
  end

  def adjustments_valid?
    payee_adjustments.empty? || payee_adjustments.all?(&:mandatory_fields?)
  end

  def child_trust_config_valid?
    return true if payee_child_trust_config.blank?

    payee_child_trust_config.mandatory_fields?
  end

  def child_trust_payment_valid?
    return true if payee_child_trust_config.blank?

    payee_child_trust_config.payment_config&.mandatory_fields?
  end

  def pay_rate_for_date(date)
    company = payee.payable.company

    if company.union_transition_status == 'stable'
      # When stable, only return active records (with effective_start_date and nil effective_end_date)
      payee_pay_rates.active_records.order(effective_start_date: :desc).first
    else
      # Original behavior for other statuses
      payee_pay_rates.current_for_date(date).first
    end
  end

  def union_config_for_date(date)
    company = payee.payable.company

    if company.union_transition_status == 'stable'
      # When stable, only return active records (with effective_start_date and nil effective_end_date)
      PayeeUnionConfig.where(internal_payee_engagement: self)
                      .active_records
                      .order(effective_start_date: :desc)
                      .first
    elsif company.union_transition_status == 'complete'
      # When complete, return records with specific effective_end_date (ignore date parameter)
      target_date = (company.effective_start_date - 1.day).strftime('%Y-%m-%d')
      PayeeUnionConfig.where(internal_payee_engagement: self, effective_end_date: target_date)
                      .order(effective_start_date: :desc)
                      .first
    else
      # Original behavior for other statuses
      payee_union_config&.class&.where(internal_payee_engagement: self)&.current_for_date(date)&.first || payee_union_config
    end
  end

  def adjustments_for_date(date)
    company = payee.payable.company

    if company.union_transition_status == 'stable'
      # When stable, only return active records (with effective_start_date and nil effective_end_date)
      payee_adjustments.active_records.order(effective_start_date: :desc)
    else
      # Original behavior for other statuses
      payee_adjustments.current_for_date(date)
    end
  end

  private

  def validate_payee_adjustments_count
    errors.add(:payee_adjustments, 'cannot exceed 10 adjustments') if payee_adjustments.kept.count > 10
  end

  def validate_payee_type
    return if payee&.payee_type&.in?(%w[employee loanout])

    errors.add(:payee, 'must be an employee or loanout')
  end

  before_discard :discard_associations
  before_undiscard :undiscard_associations

  def discard_associations
    single_associations = [payee_union_config, payee_child_trust_config].compact
    single_associations.each(&:discard)

    collection_associations = [representatives, payee_pay_rates, payee_adjustments]
    collection_associations.each { |assoc| assoc.without_discarded.each(&:discard) }
  end

  def undiscard_associations
    single_associations = [payee_union_config, payee_child_trust_config].compact
    single_associations.each(&:undiscard)

    collection_associations = [representatives, payee_pay_rates, payee_adjustments]
    collection_associations.each { |assoc| assoc.discarded.each(&:undiscard) }
  end
end
