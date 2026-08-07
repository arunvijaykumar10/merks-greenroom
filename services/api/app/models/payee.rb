class Payee < ApplicationRecord
  include Discard::Model
  include OnboardingStageable
  include PayrollConstants

  # Constants for error messages
  TAX_PROFILE_INCOMPLETE = 'Tax profile incomplete'.freeze
  PAYMENT_CONFIG_INCOMPLETE = 'Payee Payment configuration incomplete'.freeze
  DIRECT_DEPOSIT_AUTHORIZATION_MISSING = 'Direct deposit authorization missing'.freeze
  WORK_LOCATION_MISSING = 'Work location missing'.freeze
  JOB_START_DATE_MISSING = 'Job start date missing'.freeze
  W9_FORM_MISSING = 'W9 form missing'.freeze
  USER_PROFILE_INCOMPLETE = 'User profile incomplete'.freeze
  BUSINESS_PROFILE_INCOMPLETE = 'Business profile incomplete'.freeze
  INTERNAL_ENGAGEMENT_MISSING = 'Internal engagement missing'.freeze
  UNION_CONFIG_INCOMPLETE = 'Union configuration incomplete'.freeze
  PAY_RATES_INCOMPLETE = 'Pay rates incomplete'.freeze
  ADJUSTMENTS_INCOMPLETE = 'Adjustments incomplete'.freeze
  REPRESENTATIVES_INCOMPLETE = 'Representatives incomplete'.freeze
  REPRESENTATIVES_ONBOARDING_DETAILS_INCOMPLETE = 'Representatives onboarding details incomplete'.freeze
  CHILD_TRUST_DETAILS_INCOMPLETE = 'Child trust details incomplete'.freeze
  CHILD_TRUST_PAYMENT_MISSING = 'Child trust payment details  missing'.freeze
  CHILD_TRUST_PAYMENT_INCOMPLETE = 'Child trust payment details incomplete'.freeze
  I9_FORM_MISSING = 'I9 form missing'.freeze
  REPRESENTATIVES_ONBOARDING_INCOMPLETE = 'Representatives onboarding incomplete'.freeze
  AGENT_MANAGER_AUTHORIZATION_MISSING = 'Agent/manager payment authorization missing'.freeze
  CHILD_TRUST_AUTHORIZATION_MISSING = 'Child trust payment authorization missing'.freeze

  validates :payee_type, inclusion: { in: VALID_PAYEE_TYPES }

  scope :is_rep, -> { where(is_rep: true) }
  scope :employees, -> { where(payee_type: 'employee') }
  scope :contractors, -> { where(payee_type: 'contractor') }
  scope :loanouts, -> { where(payee_type: 'loanout') }
  scope :vendors, -> { where(payee_type: 'vendor') }

  # Type predicates (Ruby 3.4.5 endless methods)
  def employee? = payee_type == 'employee'
  def contractor? = payee_type == 'contractor'
  def loanout? = payee_type == 'loanout'
  def vendor? = payee_type == 'vendor'

  has_many :audit_logs, as: :entity, class_name: 'AuditLog', dependent: :destroy
  after_create :create_audit
  after_update :update_audit, :notify_payee_onboarded

  # Attribute accessor for i9_data JSON column
  attribute :i9_data, :json, default: -> { {} }

  # Polymorphic association to UserProfile or BusinessProfile
  belongs_to :payable, polymorphic: true

  # Associations
  belongs_to :work_location, optional: true
  has_one :internal_payee_engagement
  has_one :union, through: :internal_payee_engagement
  has_many :tax_profiles
  has_one :payment_config, as: :paymentable
  has_many :documents, as: :documentable, dependent: :destroy
  has_many :addresses, as: :addressable
  has_many :email_logs, dependent: :destroy
  has_many :payroll_line_items, dependent: :destroy
  has_many :payroll_runs, through: :payroll_line_items

  has_many :payee_union_configs, dependent: :destroy
  has_many :year_end_forms, dependent: :destroy
  has_many :payroll_reimbursements, as: :reimbursable, dependent: :destroy
  has_one :union_transition_acknowledgment, dependent: :destroy

  has_one_attached :validation_document

  # Validations
  validate :i9_data_only_for_employee

  # Cascade discard and undiscard
  before_discard :discard_associations
  before_undiscard :undiscard_associations

  # Ransack configuration for search
  def self.ransackable_attributes(_auth_object = nil)
    %w[payee_type onboarded job_start_date job_end_date created_at updated_at]
  end

  def self.ransackable_associations(_auth_object = nil)
    %w[payable]
  end

  def check_and_update_onboarded_status
    PayeeOnboardingJob.perform_unique_later(id)
  end

  def onboarding_complete?
    return false if payable.blank?

    case payee_type
    when 'employee'
      employee_onboarding_reasons.empty?
    when 'vendor', 'contractor'
      vendor_contractor_onboarding_reasons.empty?
    when 'loanout'
      loanout_onboarding_reasons.empty?
    else
      false
    end
  end

  def onboarding_status_details
    return [] if onboarding_complete?

    case payee_type
    when 'employee'
      employee_onboarding_reasons
    when 'vendor', 'contractor'
      vendor_contractor_onboarding_reasons
    when 'loanout'
      loanout_onboarding_reasons
    else
      []
    end
  end

  def employee_onboarding_complete?
    [
      payable.is_a?(CompanyMember),
      payable&.mandatory_fields?,
      internal_payee_engagement&.mandatory_fields?,
      all_tax_profiles_submitted?,
      payment_config&.mandatory_fields?,
      document?('i9_form'),
      direct_deposit_authorization_complete?,
      child_trust_authorization_complete?,
      agent_manager_authorization_complete?,
      representatives_onboarding_complete?,
      work_location.present?,
      job_start_date.present?
    ].all?(&:itself)
  end

  def loanout_onboarding_complete?
    [
      internal_payee_engagement&.mandatory_fields?,
      payable&.mandatory_fields?,
      all_tax_profiles_submitted?,
      payment_config&.mandatory_fields?,
      document?('w9_form'),
      direct_deposit_authorization_complete?,
      work_location.present?,
      job_start_date.present?,
      payable&.user_profile&.mandatory_fields?
    ].all?(&:itself)
  end

  def vendor_contractor_onboarding_complete?
    if payable.instance_of?(::ExternalCompanyMember)
      business_profile_onboarding_complete?
    else
      user_onboarding_complete?
    end
  end

  def business_profile_onboarding_complete?
    [
      payable&.mandatory_fields?,
      all_tax_profiles_submitted?,
      payment_config&.mandatory_fields?,
      document?('w9_form'),
      direct_deposit_authorization_complete?,
      work_location.present?,
      job_start_date.present?
    ].all?
  end

  def user_onboarding_complete?
    [
      payable.is_a?(CompanyMember),
      payable&.profile&.mandatory_fields?,
      payment_config&.mandatory_fields?,
      all_tax_profiles_submitted?,
      document?('w9_form'),
      direct_deposit_authorization_complete?,
      work_location.present?,
      job_start_date.present?
    ].all?
  end

  def all_tax_profiles_submitted?
    tax_profiles.any? && tax_profiles.all? { |tp| tp.ext_api_id.present? && tp.submitted != false }
  end

  def send_manual_onboarding_complete(attachments: [], cc_emails: [])
    return false unless can_receive_email?

    # Convert attachments to serializable format
    serializable_attachments = attachments.to_a.filter_map do |attachment|
      if attachment.respond_to?(:signed_id)
        attachment.signed_id
      elsif attachment.is_a?(String)
        attachment
      end
    end

    PayeeOnboardingNotificationJob.perform_later(id, :manual_complete,
                                                 attachments: serializable_attachments,
                                                 cc_emails: cc_emails)
    true
  end

  def send_custom_message(subject:, message:, attachments: [], cc_emails: [])
    return false unless can_receive_email?
    return false if subject.blank? || message.blank?

    # Convert attachments to serializable format (signed IDs or URLs)
    serializable_attachments = attachments.to_a.filter_map do |attachment|
      if attachment.respond_to?(:signed_id)
        attachment.signed_id
      elsif attachment.is_a?(String)
        attachment
      # Hash attachment (filename + content + content_type)
      elsif attachment.is_a?(Hash)
        attachment.slice(:filename, :content, :content_type)
      end
    end

    PayeeOnboardingNotificationJob.perform_later(id, :custom_message,
                                                 subject: subject,
                                                 message: message,
                                                 attachments: serializable_attachments,
                                                 cc_emails: cc_emails.to_a)
    true
  end

  def document?(document_type)
    documents.kept.payee_tax_forms.exists?(document_type: document_type)
  end

  def full_name
    case payable
    when CompanyMember
      payable&.profile&.full_name
    when ExternalCompanyMember
      payable&.business_profile&.company_name
    else
      'Unknown Payee'
    end
  end

  # Helper methods (Ruby 3.4.5 endless methods)
  def union_member?
    payable.is_a?(CompanyMember) && payable&.access_role&.category == 'union'
  end

  def company_member
    payable if payable.is_a?(CompanyMember)
  end

  def company_name
    payable&.company&.name if payable.is_a?(CompanyMember) || payable.is_a?(ExternalCompanyMember)
  end

  private

  def employee_onboarding_reasons
    [
      validate_employee_profile,
      validate_work_details,
      validate_engagement_config,
      validate_employee_documents,
      validate_employee_authorizations
    ].flatten.compact
  end

  def vendor_contractor_onboarding_reasons
    if payable.instance_of?(::ExternalCompanyMember)
      external_company_member_reasons
    else
      company_member_vendor_reasons
    end
  end

  def external_company_member_reasons
    reasons = []
    reasons << BUSINESS_PROFILE_INCOMPLETE unless payable&.mandatory_fields?
    reasons << WORK_LOCATION_MISSING if work_location.blank?
    reasons << JOB_START_DATE_MISSING if job_start_date.blank?
    reasons << TAX_PROFILE_INCOMPLETE unless all_tax_profiles_submitted?
    reasons << PAYMENT_CONFIG_INCOMPLETE unless payment_config&.mandatory_fields?
    reasons << W9_FORM_MISSING unless document?('w9_form')
    reasons << DIRECT_DEPOSIT_AUTHORIZATION_MISSING unless direct_deposit_authorization_complete?
    reasons
  end

  def company_member_vendor_reasons
    reasons = []
    reasons << USER_PROFILE_INCOMPLETE unless payable.is_a?(CompanyMember) && payable&.profile&.mandatory_fields?
    reasons << WORK_LOCATION_MISSING if work_location.blank?
    reasons << JOB_START_DATE_MISSING if job_start_date.blank?
    reasons << TAX_PROFILE_INCOMPLETE unless all_tax_profiles_submitted?
    reasons << PAYMENT_CONFIG_INCOMPLETE unless payment_config&.mandatory_fields?
    reasons << W9_FORM_MISSING unless document?('w9_form')
    reasons << DIRECT_DEPOSIT_AUTHORIZATION_MISSING unless direct_deposit_authorization_complete?
    reasons
  end

  def loanout_onboarding_reasons
    [
      validate_loanout_profiles,
      validate_work_details,
      validate_loanout_engagement,
      validate_loanout_documents
    ].flatten.compact
  end

  def validate_employee_profile
    USER_PROFILE_INCOMPLETE unless payable.is_a?(CompanyMember) && payable&.mandatory_fields?
  end

  def validate_work_details
    [].tap do |reasons|
      reasons << WORK_LOCATION_MISSING if work_location.blank?
      reasons << JOB_START_DATE_MISSING if job_start_date.blank?
    end
  end

  def validate_engagement_config
    return [INTERNAL_ENGAGEMENT_MISSING] if internal_payee_engagement.blank?

    [].tap do |reasons|
      reasons << UNION_CONFIG_INCOMPLETE unless internal_payee_engagement.union_config_valid?
      reasons << PAY_RATES_INCOMPLETE unless internal_payee_engagement.pay_rates_valid?
      reasons << ADJUSTMENTS_INCOMPLETE unless internal_payee_engagement.adjustments_valid?
      reasons << REPRESENTATIVES_ONBOARDING_DETAILS_INCOMPLETE unless internal_payee_engagement.representatives_valid?
      reasons << CHILD_TRUST_DETAILS_INCOMPLETE unless internal_payee_engagement.child_trust_config_valid?
      reasons.concat(validate_child_trust_payment)
    end
  end

  def validate_child_trust_payment
    return [] if internal_payee_engagement&.payee_child_trust_config.blank?

    config = internal_payee_engagement.payee_child_trust_config
    return [CHILD_TRUST_PAYMENT_MISSING] if config.payment_config.blank?
    return [CHILD_TRUST_PAYMENT_INCOMPLETE] unless internal_payee_engagement.child_trust_payment_valid?

    []
  end

  def validate_employee_documents
    [].tap do |reasons|
      reasons << TAX_PROFILE_INCOMPLETE unless all_tax_profiles_submitted?
      reasons << PAYMENT_CONFIG_INCOMPLETE unless payment_config&.mandatory_fields?
      reasons << I9_FORM_MISSING unless document?('i9_form')
    end
  end

  def validate_employee_authorizations
    [].tap do |reasons|
      reasons << REPRESENTATIVES_ONBOARDING_INCOMPLETE unless representatives_onboarding_complete?
      reasons << AGENT_MANAGER_AUTHORIZATION_MISSING unless agent_manager_authorization_complete?
      reasons << DIRECT_DEPOSIT_AUTHORIZATION_MISSING unless direct_deposit_authorization_complete?
      reasons << CHILD_TRUST_AUTHORIZATION_MISSING unless child_trust_authorization_complete?
    end
  end

  def validate_loanout_profiles
    [].tap do |reasons|
      reasons << BUSINESS_PROFILE_INCOMPLETE unless payable&.mandatory_fields?
      reasons << USER_PROFILE_INCOMPLETE unless payable&.user_profile&.mandatory_fields?
    end
  end

  def validate_loanout_engagement
    return [INTERNAL_ENGAGEMENT_MISSING] if internal_payee_engagement.blank?

    [].tap do |reasons|
      reasons << UNION_CONFIG_INCOMPLETE unless internal_payee_engagement.union_config_valid?
      reasons << PAY_RATES_INCOMPLETE unless internal_payee_engagement.pay_rates_valid?
      reasons << ADJUSTMENTS_INCOMPLETE unless internal_payee_engagement.adjustments_valid?
      reasons << REPRESENTATIVES_INCOMPLETE unless internal_payee_engagement.representatives_valid?
    end
  end

  def validate_loanout_documents
    [].tap do |reasons|
      reasons << TAX_PROFILE_INCOMPLETE unless all_tax_profiles_submitted?
      reasons << PAYMENT_CONFIG_INCOMPLETE unless payment_config&.mandatory_fields?
      reasons << W9_FORM_MISSING unless document?('w9_form')
      reasons << DIRECT_DEPOSIT_AUTHORIZATION_MISSING unless direct_deposit_authorization_complete?
    end
  end

  def representatives_onboarding_complete?
    return true unless internal_payee_engagement.respond_to?(:representatives) && internal_payee_engagement.representatives&.exists?

    internal_payee_engagement.representatives.kept.all? do |representative|
      representative.payee&.onboarding_complete?
    end
  end

  def agent_manager_authorization_complete?
    return true unless internal_payee_engagement.respond_to?(:representatives) && internal_payee_engagement.representatives&.exists?

    document?('agent_manager_payment_authorization')
  end

  def direct_deposit_authorization_complete?
    return true unless payment_config&.payment_method == 'direct_deposit'

    document?('direct_deposit_authorization')
  end

  def child_trust_authorization_complete?
    return true unless employee? && internal_payee_engagement&.payee_child_trust_config.present?

    document?('child_trust_payment_authorization')
  end

  def i9_data_only_for_employee
    return unless self[:i9_data].present? && self[:payee_type].present?

    return if employee?

    errors.add(:i9_data, 'is only allowed for employee')
  end

  def discard_associations
    internal_payee_engagement&.discard
    tax_profiles.each(&:discard)
    payment_config&.discard
    documents.payee_tax_forms.without_discarded.each(&:discard)
  end

  def undiscard_associations
    internal_payee_engagement&.undiscard
    tax_profiles.each(&:undiscard)
    payment_config&.undiscard
    documents.payee_tax_forms.discarded.each(&:undiscard)
  end

  def send_self_onboarding_alert(onboarding_url, attachments: [], cc_emails: [])
    return false unless can_receive_email?

    PayeeOnboardingNotificationJob.perform_later(id, :self_onboarding,
                                                 onboarding_url: onboarding_url,
                                                 attachments: attachments,
                                                 cc_emails: cc_emails)
    true
  end

  # Pattern matching for email capability (Ruby 3.4.5)
  def can_receive_email?
    case payable
    when CompanyMember then payable&.profile&.email&.present?
    when ExternalCompanyMember then payable&.business_profile&.email&.present?
    else false
    end
  end

  def create_audit
    AuditLogService.create_log(
      entity_type: 'Payee',
      entity_id: id,
      action: :created,
      changed_by: Current.user_profile&.id,
      change_details: attributes.slice('id', 'payee_type', 'payable_type', 'payable_id').merge(
        'company_name' => company_name
      )
    )
  end

  def update_audit
    changes_to_log = saved_changes.except('updated_at')
    return if changes_to_log.blank?

    AuditLogService.create_log(
      entity_type: 'Payee',
      entity_id: id,
      action: :updated,
      changed_by: Current.user_profile&.id,
      change_details: changes_to_log.transform_values(&:last).merge(
        'company_name' => company_name
      )
    )
  end

  def notify_payee_onboarded
    return unless saved_change_to_onboarded?
    return unless onboarded?

    company = payable&.company
    return unless company

    eligible_admins = company.user_profiles
                             .joins(:company_members)
                             .joins('JOIN access_roles ON company_members.access_role_id = access_roles.id')
                             .where(access_roles: { role_type: 'admin' })
                             .where(company_members: { active: true })
                             .includes(:notification_preference)
                             .select do |admin|
                               admin.notification_preference&.settings&.dig('completion',
                                                                            'payees_onboarded') == true
    end.uniq(&:email)

    return if eligible_admins.empty?

    Mailer.payees_onboarding_reminder(company, eligible_admins, self).deliver_later
  end
end
