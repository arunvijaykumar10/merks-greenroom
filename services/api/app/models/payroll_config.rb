class PayrollConfig < ApplicationRecord
  include Discard::Model

  # Constants
  CALCULATION_MODES = %w[same_week in_arrears].freeze

  belongs_to :company

  # Validations
  validates :calculation_mode, inclusion: { in: CALCULATION_MODES }, allow_nil: true
  validates :check_delivery_preference, inclusion: { in: ['Send to employer\'s registered address', 'Send directly to beneficiaries'] }, allow_blank: true
  validates :company, presence: true, on: :submit_for_review
  validates :frequency, presence: true, on: :submit_for_review
  validates :period, presence: true, on: :submit_for_review
  validates :start_date, presence: true, on: :submit_for_review
  validates :check_start_number,
            format: { with: /\A\d+\z/, message: 'must contain only numbers' },
            length: { minimum: 4, maximum: 6 },
            allow_blank: true
  validates :check_start_number,
            presence: true,
            on: :submit_for_review
  # Callbacks
  before_save :update_filling_status
  after_update :update_signature_stage, if: :signature_fields_changed?
  after_save :update_company_stage

  # Scopes
  scope :active, -> { where(active: true) }
  scope :approved, -> { where(approved: true) }
  scope :pending_approval, -> { where(approved: false) }

  def same_week?
    calculation_mode == 'same_week'
  end

  def in_arrears?
    calculation_mode == 'in_arrears' || calculation_mode.nil?
  end

  private

  def update_filling_status
    required_fields = %i[frequency period start_date]
    filled_fields = required_fields.count { |field| self[field].present? }

    self.filling_status = case filled_fields
                          when 0
                            'incomplete'
                          when required_fields.length
                            'complete'
                          else
                            'partially_complete'
                          end
  end

  def signature_fields_changed?
    saved_change_to_check_start_number? ||
      saved_change_to_check_delivery_preference?
  end

  def update_signature_stage
    company.send(:signature_completed)
  end

  def update_company_stage
    company.send(:company_details_completed)
  end
end
