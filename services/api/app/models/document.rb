class Document < ApplicationRecord
  include Discard::Model

  belongs_to :documentable, polymorphic: true
  belongs_to :uploaded_by, class_name: 'UserProfile', optional: true
  belongs_to :generated_report, optional: true

  has_one_attached :file

  DOCUMENT_CATEGORIES = %w[company_signature payee_tax_form payroll_bill report].freeze

  DOCUMENT_TYPES = {
    'company_signature' => %w[primary_signature secondary_signature custom],
    'payee_tax_form' => %w[
      w4_form
      w9_form
      i9_form
      direct_deposit_authorization
      anti_harassment_policy
      confidentiality_agreement
      agent_manager_payment_authorization
      child_trust_payment_authorization
      custom
    ],
    'payroll_bill' => %w[vendor_bill expense_receipt custom],
    'report' => %w[generated_pdf generated_csv payroll_register summary_report custom]
  }.freeze

  validates :document_category, presence: true, inclusion: { in: DOCUMENT_CATEGORIES }
  validates :document_type, presence: true
  validates :file, presence: true
  validates :version, presence: true, numericality: { greater_than: 0 }
  validate :title_required_for_custom
  validate :document_type_matches_category

  before_validation :set_version, on: :create
  after_create :create_audit_log
  after_create :update_payee_onboarding_status, if: :payee_document?

  scope :company_signatures, -> { where(document_category: 'company_signature') }
  scope :payee_tax_forms, -> { where(document_category: 'payee_tax_form') }
  scope :payroll_bills, -> { where(document_category: 'payroll_bill') }
  scope :current_versions, -> { where(replaces_document_id: nil) }
  scope :by_document_type_latest_first, ->(doc_type) { where(document_type: doc_type).order(version: :desc) }
  scope :reports, -> { where(document_category: 'report') }

  def self.ransackable_attributes
    %w[document_category document_type title created_at]
  end

  def self.latest_version_for(doc_type)
    by_document_type_latest_first(doc_type).first
  end

  private

  def title_required_for_custom
    if document_type == 'custom' && title.blank?
      errors.add(:title, 'must be present for custom documents')
    elsif document_type != 'custom' && title.present?
      errors.add(:title, 'is only allowed for custom documents')
    end
  end

  def document_type_matches_category
    valid_types = DOCUMENT_TYPES[document_category]
    return if valid_types&.include?(document_type)

    errors.add(:document_type, "invalid for #{document_category} category")
  end

  def create_audit_log
    entity_type, entity_id = determine_audit_entity
    change_details = {
      action: 'document_uploaded',
      document_category: document_category,
      document_type: document_type
    }

    case entity_type
    when 'Company'
      company = Company.find_by(id: entity_id)
      change_details['company_name'] = company&.name
    when 'Payee'
      payee = Payee.find_by(id: entity_id)
      change_details['company_name'] = payee&.company_name
    else
      change_details['company_name'] = 'Unknown Entity'
    end

    AuditLogService.create_log(
      entity_type: entity_type,
      entity_id: entity_id,
      action: :updated,
      changed_by: uploaded_by&.id,
      change_details: change_details
    )
  end

  def set_version
    return if version.present?

    last_version = self.class.where(
      documentable: documentable,
      document_type: document_type
    ).maximum(:version) || 0

    self.version = last_version + 1
  end

  def determine_audit_entity
    case documentable_type
    when 'Company'
      ['Company', documentable_id]
    when 'Payee', 'PayeeEngagement'
      payee_id = documentable_type == 'Payee' ? documentable_id : documentable&.payee&.id
      ['Payee', payee_id]
    when 'PayrollRun'
      ['PayrollRun', documentable_id]
    else
      [documentable_type, documentable_id]
    end
  end

  def payee_document?
    documentable_type == 'Payee'
  end

  def update_payee_onboarding_status
    documentable&.check_and_update_onboarded_status
  end
end
