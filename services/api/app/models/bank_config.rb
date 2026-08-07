class BankConfig < ApplicationRecord
  include Discard::Model

  belongs_to :company

  before_validation :set_default_method
  # Callbacks
  before_validation :set_default_method
  before_save :update_filling_status

  validates :company, presence: true, on: :submit_for_review
  validates :bank_name, :account_number, presence: true, on: :submit_for_review
  validates :active, inclusion: { in: [true, false] }
  validates :authorized, inclusion: { in: [true, false] }
  validates :routing_number_ach, format: { with: /\A\d{9}\z/, message: 'must be 9 digits' }, on: :submit_for_review
  validates :routing_number_wire, format: { with: /\A\d{9}\z/, message: 'must be 9 digits' }, on: :submit_for_review
  validates :account_type, inclusion: { in: %w[checking savings] }, on: :submit_for_review
  validates :default_method, inclusion: { in: %w[ach wire] }, allow_blank: true

  def complete?
    bank_name.present? && account_number.present? && routing_number_ach.present? && routing_number_wire.present? && account_type.present?
  end

  # Scopes
  scope :active, -> { where(active: true) }
  scope :approved, -> { where(approved: true) }
  scope :pending_approval, -> { where(approved: false) }

  private

  def set_default_method
    self.default_method = 'ach' if default_method.blank?
  end

  def update_filling_status
    required_fields = %i[bank_name account_number routing_number_ach routing_number_wire account_type
                         authorized]
    filled_fields = required_fields.count do |field|
      field == :authorized ? self[field] == true : self[field].present?
    end

    self.filling_status = case filled_fields
                          when 0
                            'incomplete'
                          when required_fields.length
                            'complete'
                          else
                            'partially_complete'
                          end
  end
end
