class Company < ApplicationRecord
  # Soft delete functionality
  include Discard::Model
  include OnboardingStageable
  include StageManageable

  # Constants
  REQUIRED_STAGES = %w[
    company_details
    bank_config
    union_config
    tax_parameters
    signature_setup
    onboard_people
  ].freeze

  OPTIONAL_STAGES = %w[
    cost_codes
    invite_admins
  ].freeze

  OPTIONAL_STAGES_WITHOUT_INVITE_ADMINS = (OPTIONAL_STAGES - ['invite_admins']).freeze
  OPTIONAL_STAGES_WITHOUT_COST_CODES = (OPTIONAL_STAGES - ['cost_codes']).freeze

  STANDARD_DOCUMENT_TYPES = %w[
    w4_form
    w9_form
    i9_form
    direct_deposit_authorization
    anti_harassment_policy
    confidentiality_agreement
    agent_manager_payment_authorization
    child_trust_payment_authorization
  ].freeze

  # Ransack configuration
  def self.ransackable_attributes(_auth_object = nil)
    %w[name code company_type created_at suspended]
  end

  def self.ransackable_associations(_auth_object = nil)
    %w[owned_by company_review]
  end

  # Associations
  belongs_to :tenant
  belongs_to :owned_by, class_name: 'UserProfile'
  has_many :company_members, dependent: :destroy
  has_many :external_company_members, dependent: :destroy
  has_many :user_profiles, through: :company_members, source: :profile
  has_one :bank_config, dependent: :destroy
  accepts_nested_attributes_for :bank_config, update_only: true
  has_many :company_union_configuration, dependent: :destroy
  accepts_nested_attributes_for :company_union_configuration, update_only: true
  has_many :addresses, as: :addressable, dependent: :destroy
  accepts_nested_attributes_for :addresses, allow_destroy: true
  alias company_addresses addresses
  has_one :payroll_config, dependent: :destroy
  accepts_nested_attributes_for :payroll_config, update_only: true
  has_one :company_review, dependent: :destroy
  has_many :member_payees, through: :company_members, source: :payees
  has_many :external_payees, through: :external_company_members, source: :payees
  has_one :company_cost_code_config, dependent: :destroy
  has_many :payroll_runs, dependent: :destroy
  has_many :vendors, dependent: :destroy
  has_one :primary_address, -> { where(address_type: 'primary').active }, class_name: 'Address', as: :addressable
  has_many :documents, as: :documentable, dependent: :destroy
  has_many :document_settings, dependent: :destroy
  has_many :tax_filings, dependent: :destroy
  has_many :union_summaries, dependent: :destroy
  has_many :company_work_locations, dependent: :destroy
  has_many :company_tax_parameters, dependent: :destroy
  has_many :generated_reports, dependent: :destroy
  has_many :union_transition_acknowledgments, dependent: :destroy
  has_many :union_transitions, class_name: 'CompanyUnionTransition', dependent: :destroy
  has_one :active_union_transition, -> { kept.where(status: %w[pending complete]) }, class_name: 'CompanyUnionTransition'

  # Convenience methods for signature access
  def signature
    documents.company_signatures.find_by(document_type: 'primary_signature')&.file
  end

  def secondary_signature
    documents.company_signatures.find_by(document_type: 'secondary_signature')&.file
  end

  has_one :cost_code_config, class_name: 'CompanyCostCodeConfig', required: false
  has_many :audit_logs, -> { where(entity_type: 'Company') }, foreign_key: :entity_id

  # Validations
  validates :name, presence: true
  validates :code, presence: true, uniqueness: true
  validates :fein, uniqueness: true, allow_blank: true
  validates :signature_type, inclusion: { in: %w[single double] }, on: :submit_for_review
  validates :primary_address, presence: true, on: :submit_for_review
  validates :signature, presence: true, on: :submit_for_review
  validates :secondary_signature, presence: true, on: :submit_for_review, if: -> { signature_type == 'double' }
  validates :company_sub_type, inclusion: { in: %w[c_corp s_corp partnership] }, allow_blank: true
  validate :company_sub_type_only_for_llc

  validates :name, :code, :fein, :company_type, :phone, presence: true, on: :approval
  validates :primary_address, presence: true, on: :approval
  validates :signature, presence: true, on: :approval
  validates :secondary_signature, presence: true, on: :approval, if: -> { signature_type == 'double' }
  validate :validate_all_referenced_tables_complete, on: :approval

  # Scopes
  scope :active, -> { kept.where(suspended: false) }
  scope :suspended, -> { kept.where(suspended: true) }
  scope :approved, -> { where(approved: true) }
  scope :filing_authorized, -> { where(filing_authorized: true) }
  scope :bank_authorized, -> { where(bank_authorized: true) }
  scope :pending_approval, -> { where(approved: false) }
  # amazonq-ignore-next-line CWE-89: Uses ActiveRecord associations and parameterized queries, no user input in SQL
  scope :admin_accessible_by, lambda { |user_profile|
    # amazonq-ignore-next-line CWE-89: ActiveRecord association join with parameterized where clause
    kept.joins(:company_members)
        .where(company_members: { profile: user_profile, active: true })
        .joins('JOIN access_roles ON company_members.access_role_id = access_roles.id')
        .where(access_roles: { role_type: 'admin' })
  }

  # Callbacks
  before_save :update_filling_status
  after_create :create_draft_review, :create_pending_onboarding_stages, :create_default_notification_preferences
  after_update :signature_completed, if: :signature_uploaded?
  after_save :company_details_completed

  def payees
    Payee.where(payable_type: 'CompanyMember', payable_id: company_members.ids)
         .or(Payee.where(payable_type: 'ExternalCompanyMember', payable_id: external_company_members.ids))
  end

  def available_documents
    document_labels = {
      'w4_form' => "W-4 (Employee's Withholding Certificate)",
      'w9_form' => 'W-9 (Taxpayer Information Form)',
      'i9_form' => 'I-9 (Employment Eligibility Verification)'
    }

    standard_docs = STANDARD_DOCUMENT_TYPES.map do |doc_type|
      { name: document_labels[doc_type] || doc_type.humanize, doc_type: doc_type, source: :standard }
    end

    custom_docs = document_settings.map do |doc|
      { id: doc.id, name: doc.name, doc_type: doc.doc_type, required: doc.required, source: :custom }
    end

    standard_docs + custom_docs
  end

  # Custom validation context
  def validate_for_review
    valid?(:submit_for_review) && all_tables_complete?
  end

  # Work locations relationship via array of IDs
  def work_locations
    WorkLocation.where(id: work_location_ids)
  end

  def all_tables_complete?
    bank_config&.filling_status == 'complete' &&
      payroll_config&.filling_status == 'complete' &&
      company_union_configuration.active.all? { |c| c.filling_status == 'complete' } &&
      company_union_configuration.active.any? &&
      filling_status == 'complete' &&
      signature.present?
  end

  def has_union_config?
    company_union_configuration.active.exists?(union_type: 'union')
  end

  def union_config_for(union)
    return nil unless union

    company_union_configuration.active.find_by(union_name: union.name)
  end

  def submit_for_review!
    # Check if company can be submitted for review
    if company_review&.status == 'submitted'
      errors.add(:base, 'Company is already submitted for review')
      return false
    end

    if company_review&.status == 'in_review'
      errors.add(:base, 'Company is currently under review')
      return false
    end

    if company_review&.status == 'approved'
      errors.add(:base, 'Company is already approved')
      return false
    end

    unless validate_for_review
      errors.add(:base, 'Company validation failed. Please ensure all required fields are completed.') if errors.empty?
      return false
    end

    user_name = "#{owned_by.first_name} #{owned_by.last_name}".strip
    previous_status = company_review&.status

    company_review.update!(
      status: 'submitted',
      submitted_at: Time.current,
      reviewed_by: nil,
      reviewed_at: nil,
      review_notes: nil
    )

    AuditLogService.create_log(
      entity_type: 'CompanyReview',
      entity_id: company_review.id,
      action: :submitted,
      changed_by: owned_by.id,
      change_details: {
        approval_status: {
          old: previous_status&.capitalize || 'Draft',
          new: 'Submitted'
        },
        company_name: name,
        reviewed_by: nil,
        review_notes: nil,
        submitted_by: user_name
      }
    )
    notification_message = if previous_status == 'changes_requested'
                             "Company #{name} has been resubmitted to Greenroom for review"
                           else
                             "Company #{name} has been submitted to Greenroom for review"
                           end

    NotificationBroadcastService.broadcast_to_super_admin(
      message: notification_message,
      payload: {
        type: 'company_submitted_for_review',
        status: 'submitted',
        company_id: id,
        id: SecureRandom.uuid,
        company_name: name,
        submitted_by: user_name,
        submitted_at: Time.current
      }
    )

    true
  rescue ActiveRecord::RecordInvalid => e
    errors.add(:base, e.message)
    false
  end

  def review_status_info
    return { status: 'not_submitted', notes: nil, reviewed_at: nil, reviewed_by: nil } unless company_review

    {
      status: company_review.status,
      notes: company_review.review_notes,
      reviewed_at: company_review.reviewed_at,
      reviewed_by: company_review.reviewed_by&.full_name
    }
  end

  # Onboarding methods
  def timeline_onboarded?
    optional_stages = if company_type == 'Single-member LLC/Sole Proprietor'
                        OPTIONAL_STAGES_WITHOUT_INVITE_ADMINS
                      else
                        OPTIONAL_STAGES
                      end

    optional_stages -= ['cost_codes'] unless has_class_codes?
    approved && filing_authorized && bank_authorized &&
      payees.exists?(onboarded: true) &&
      REQUIRED_STAGES.all? { |stage| stage_completed?(stage) } &&
      optional_stages.all? { |stage| stage_completed?(stage) || stage_skipped?(stage) }
  end

  def stage_completed?(key)
    onboarding_stages.exists?(stage_key: key, status: 'completed')
  end

  def stage_skipped?(key)
    onboarding_stages.exists?(stage_key: key, status: 'skipped')
  end

  # Union transition helper methods (backward compatibility)
  def union_transition_status
    active_union_transition&.status || 'stable'
  end

  def union_transition_target
    active_union_transition&.target_union
  end

  def union_transition_started_at
    active_union_transition&.started_at
  end

  def effective_start_date
    active_union_transition&.effective_start_date
  end

  def effective_end_date
    active_union_transition&.effective_end_date
  end

  def in_union_transition?
    active_union_transition.present?
  end

  def can_create_payroll?
    return true unless in_union_transition?

    # Allow payroll creation if current date is before effective start date
    effective_start_date.nil? || Date.current < effective_start_date
  end

  def start_union_transition!(target_union_status, effective_date)
    transaction do
      # Create new union transition record
      union_transitions.create!(
        status: 'pending',
        target_union: target_union_status,
        started_at: Time.current,
        effective_start_date: effective_date,
        effective_end_date: nil # Will be set when transition completes
      )

      # Create acknowledgments for all eligible payees
      payees.where(payee_type: %w[employee loanout]).find_each do |payee|
        union_transition_acknowledgments.find_or_create_by!(payee: payee)
      end
    end
  end

  def complete_union_transition!
    transaction do
      return unless active_union_transition

      # Finalize the transition (marks as stable and discards)
      active_union_transition.finalize!

      # Clean up acknowledgments
      union_transition_acknowledgments.destroy_all
    end
  end

  private

  def update_filling_status
    required_fields = %i[name code fein company_type phone]
    filled_fields = required_fields.count { |field| self[field].present? }
    has_address = addresses.primary.exists?
    has_payroll_config = payroll_config&.frequency.present? &&
                         payroll_config&.period.present? &&
                         payroll_config&.start_date.present?
    self.filling_status = case filled_fields
                          when 0
                            'incomplete'
                          when required_fields.length
                            if has_address && has_payroll_config
                              'complete'
                            else
                              'partially_complete'
                            end
                          else
                            'partially_complete'
                          end
  end

  def validate_all_referenced_tables_complete
    errors.add(:bank_config, 'must be present and complete') if bank_config.blank? || !bank_config.complete?
    errors.add(:payroll_config, 'must be present and complete') if payroll_config.blank?
    errors.add(:addresses, 'must have at least one address') if addresses.blank?
    errors.add(:company_union_configuration, 'must have union configuration') if company_union_configuration.blank?
    errors.add(:signature, 'must have a signature') if signature.blank?
    return unless secondary_signature.blank? && signature_type == 'double'

    errors.add(:secondary_signature,
               'must have a secondary signature')
  end

  def create_draft_review
    create_company_review!(status: 'draft') unless company_review
  end

  def create_pending_onboarding_stages
    optional_stages = company_type == 'Single-member LLC/Sole Proprietor' ? OPTIONAL_STAGES_WITHOUT_INVITE_ADMINS : OPTIONAL_STAGES
    stages_to_create = REQUIRED_STAGES + optional_stages

    stages_to_create.each do |stage_key|
      onboarding_stages.find_or_create_by(stage_key: stage_key) do |stage|
        stage.status = 'not_started'
        stage.updated_by = Current.user_profile
      end
    end
  end

  def signature_uploaded?
    signature.present? && signature.attached?
  end

  def signature_or_check_number_updated?
    signature_uploaded? || (payroll_config&.saved_change_to_check_start_number? && payroll_config.check_start_number.present?)
  end

  def create_default_notification_preferences
    return if owned_by.notification_preference.present?

    owned_by.create_notification_preference!(
      settings: NotificationPreference.default_settings
    )
  end

  def company_sub_type_only_for_llc
    return unless company_sub_type.present? && company_type != 'Limited Liability Company'

    errors.add(:company_sub_type, 'can only be set for Limited Liability Company')
  end

  def signature_completed
    mark_stage_status(self, 'signature_setup', nil)
  end

  def company_details_completed
    mark_stage_status(self, 'company_details', filling_status)
  end
end
