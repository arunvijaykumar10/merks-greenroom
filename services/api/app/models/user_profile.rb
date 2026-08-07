class UserProfile < ApplicationRecord
  # Soft delete functionality
  include Discard::Model

  # Ransack configuration for search
  def self.ransackable_attributes(_auth_object = nil)
    %w[first_name last_name email]
  end

  # Associations
  has_one :user_credential, dependent: :destroy
  has_many :company_members, foreign_key: :profile_id, dependent: :destroy
  has_many :companies, through: :company_members
  has_many :company_access_logs
  has_many :addresses, as: :addressable, dependent: :destroy
  accepts_nested_attributes_for :addresses, allow_destroy: true
  has_one :tenant, dependent: :destroy
  has_many :notifications, dependent: :destroy
  has_many :vendors, as: :vendorable, dependent: :destroy
  has_one :notification_preference, dependent: :destroy
  has_many :business_profiles, foreign_key: :primary_contact_id, dependent: :nullify
  after_update :update_audit

  # Validations
  validates :email, presence: true, uniqueness: { scope: :discarded_at }, format: { with: URI::MailTo::EMAIL_REGEXP, message: 'is invalid' }
  validates :phone_no, format: { with: /\A\d{10}\z/, message: 'must be 10 digits' }, allow_nil: true

  # Scopes
  scope :active, -> { kept }
  scope :inactive, -> { discarded }

  # Instance methods
  def full_name
    "#{first_name} #{last_name}"
  end

  def super_admin?
    super_admin
  end

  def admin?
    # Check if user has admin role in any company
    company_members.joins(:access_role).exists?(access_roles: { role_type: 'admin' })
  end

  def employee?
    # Regular user/employee (not admin or super admin)
    !super_admin? && !admin?
  end

  def access_role_for_company(company)
    company_members.joins(:access_role).find_by(company: company)&.access_role
  end

  def access_role_name_for_company(company)
    access_role_for_company(company)&.name
  end

  def age
    return nil unless dob

    begin
      birth_date = case dob
                   when String
                     Date.parse(dob)
                   when Date
                     dob
                   when DateTime, Time
                     dob.to_date
                   else
                     return nil
                   end
      ((Date.current - birth_date) / 365.25).to_i
    rescue ArgumentError, TypeError
      nil
    end
  end

  def minor?
    age && age < 18
  end

  def mandatory_fields?
    first_name.present? && last_name.present? && email.present? &&
      ssn.present? && gender.present?
  end

  def mandatory_address_fields?
    primary_address = addresses.primary.first
    primary_address&.mandatory_fields?
  end

  private

  def update_audit
    return unless saved_changes.any?

    changes_to_log = saved_changes.except('updated_at')
    return if changes_to_log.blank?

    payees = Payee.where(payable_type: 'CompanyMember', payable_id: company_members.ids)
    return unless payees.exists?

    payees.find_each do |payee|
      AuditLogService.create_log(
        entity_type: 'Payee',
        entity_id: payee.id,
        action: :updated,
        changed_by: Current.user_profile&.id,
        change_details: {
          'action' => 'employee_details_updated',
          'changes' => changes_to_log.transform_values(&:last)
        }
      )
    end
  end
end
