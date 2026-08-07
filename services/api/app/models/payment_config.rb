class PaymentConfig < ApplicationRecord
  include Discard::Model

  belongs_to :paymentable, polymorphic: true
  has_many :addresses, as: :addressable
  has_one :mailing_address, -> { where(address_type: 'primary') }, class_name: 'Address', as: :addressable
  before_save :validate_mailing_address
  after_create :create_audit
  after_update :update_audit, if: -> { saved_changes.except('updated_at').present? }

  def mandatory_fields?
    return false if payment_method.blank?

    case payment_method
    when 'direct_deposit'
      bank_name.present? &&
        routing_number.present? &&
        account_type.present? &&
        bank_account_number.present? &&
        account_holder_name.present?
    when 'check'
      mailing_address&.mandatory_fields?
    else
      false
    end
  end

  def company_name
    return nil unless paymentable_type == 'Payee'

    paymentable&.company_name
  end

  private

  def validate_mailing_address
    return unless payment_method == 'check' && mailing_address.present?

    validation_service = AddressValidationService.new
    result = validation_service.validate_address(mailing_address.attributes.symbolize_keys)

    return if result[:success]

    errors.add(:mailing_address, "Address validation failed: #{result[:error]}")
    throw :abort
  end

  def create_audit
    AuditLogService.create_log(
      entity_type: 'Payee',
      entity_id: paymentable_id,
      action: :updated,
      changed_by: Current.user_profile&.id,
      change_details: {
        'action' => 'payment_config_created',
        'attributes' => attributes.slice(*self.class.column_names),
        'company_name' => company_name
      }
    )
  end

  def update_audit
    changes_to_log = saved_changes.except('updated_at')
    return if changes_to_log.blank?

    AuditLogService.create_log(
      entity_type: 'Payee',
      entity_id: paymentable_id,
      action: :updated,
      changed_by: Current.user_profile&.id,
      change_details: {
        'action' => 'payment_config_updated',
        'changes' => changes_to_log.transform_values(&:last),
        'company_name' => company_name
      }
    )
  end
end
