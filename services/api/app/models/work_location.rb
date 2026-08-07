class WorkLocation < ApplicationRecord
  include Discard::Model

  # Associations
  has_one :address, as: :addressable, dependent: :destroy
  accepts_nested_attributes_for :address

  # Validations
  validates :name, presence: true
  validates :description, presence: true

  # Scopes
  scope :active, -> { kept }

  def full_address
    return nil unless address

    parts = [
      address.address_line_1,
      address.address_line_2,
      address.city,
      address.state,
      address.zip_code
    ].compact.compact_blank

    parts.join(', ')
  end
end
