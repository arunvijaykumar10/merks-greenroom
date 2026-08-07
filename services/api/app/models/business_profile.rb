class BusinessProfile < ApplicationRecord
  # Explicit attribute definitions
  attribute :company_name, :string
  attribute :fein, :string
  attribute :email, :string

  # Ransack configuration for search
  def self.ransackable_attributes(_auth_object = nil)
    %w[company_name email]
  end

  belongs_to :primary_contact, class_name: 'UserProfile', optional: true
  has_many :external_company_members
  has_many :addresses, as: :addressable, dependent: :destroy
  has_many :vendors, as: :vendorable, dependent: :destroy
  accepts_nested_attributes_for :addresses, allow_destroy: true
  accepts_nested_attributes_for :primary_contact

  validates :email, presence: true, uniqueness: { scope: :discarded_at }, format: { with: URI::MailTo::EMAIL_REGEXP, message: 'is invalid' }

  before_save :validate_addresses_with_api

  def mandatory_fields?
    return false unless company_name.present? && fein.present? && email.present? && primary_contact.present?

    primary_address = addresses.primary.first
    primary_address&.mandatory_fields?
  end

  private

  def validate_addresses_with_api
    addresses.primary.each do |address|
      next if address.marked_for_destruction?

      validation_service = AddressValidationService.new
      result = validation_service.validate_address(address.attributes.symbolize_keys)

      unless result[:success]
        errors.add(:addresses, "Address validation failed: #{result[:error]}")
        throw :abort
      end
    end
  end
end
