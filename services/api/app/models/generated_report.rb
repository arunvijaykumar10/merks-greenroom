class GeneratedReport < ApplicationRecord
  belongs_to :company
  has_many :documents, dependent: :destroy

  before_create :generate_code

  REPORT_TYPES = %w[
    payroll-register
    payee-pay-stubs
    union-reports-register
    company-taxes
  ].freeze

  validates :start_date, :end_date, :report_type, :report_name, presence: true
  validates :status, inclusion: { in: %w[processing completed failed] }
  validates :report_type, inclusion: { in: REPORT_TYPES }
  validates :code, uniqueness: true

  scope :completed, -> { where(status: 'completed') }
  scope :for_date_range, ->(start_date, end_date) { where(start_date: start_date, end_date: end_date) }

  def to_param
    code
  end

  private

  def generate_code
    self.code = "rep_#{SecureRandom.hex(8)}"
  end
end
