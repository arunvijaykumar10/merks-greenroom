class Address < ApplicationRecord
  belongs_to :addressable, polymorphic: true

  validates :address_type, presence: true, on: :submit_for_review
  validates :address_line_1, :city, :state, :zip_code, :active_from, presence: true, on: :submit_for_review
  validates :country, inclusion: { in: %w[US CA] }, on: :submit_for_review

  # Scopes
  scope :primary, -> { where(address_type: 'primary') }
  scope :active, lambda {
    where('active_from <= ? AND (active_until IS NULL OR active_until >= ?)', Time.current, Time.current)
  }
  scope :current, -> { active }

  # Callbacks
  before_save :handle_primary_address_change, if: -> { address_type == 'primary' }

  def mandatory_fields?
    address_type.present? &&
      address_line_1.present? &&
      city.present? &&
      state.present? &&
      zip_code.present? &&
      country.present? &&
      active_from.present?
  end

  private

  def handle_primary_address_change
    # Mark only current primary addresses as discarded and set active_until
    return unless addressable.respond_to?(:addresses)

    addressable.addresses.where.not(id: id).where(address_type: 'primary').update_all(
      address_type: 'discarded',
      active_until: Time.current
    )
  end
end
