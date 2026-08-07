class CompanyReview < ApplicationRecord
  # Associations
  belongs_to :company
  belongs_to :reviewed_by, class_name: 'UserProfile', optional: true

  # Validations
  validates :status, presence: true, inclusion: { in: %w[draft submitted in_review approved changes_requested] }

  # Callbacks
  after_update :approve_company_records, if: -> { saved_change_to_status? && status == 'approved' }

  # Scopes
  scope :draft, -> { where(status: 'draft') }
  scope :submitted, -> { where(status: 'submitted') }
  scope :in_review, -> { where(status: 'in_review') }
  scope :approved, -> { where(status: 'approved') }
  scope :changes_requested, -> { where(status: 'changes_requested') }

  def submit_for_review!
    update!(status: 'submitted', submitted_at: Time.current)

    create_audit_log!(
      reviewed_by: nil,
      action: :submit_for_review
    )
  end

  def start_review!(reviewed_by:)
    update!(
      status: 'in_review',
      reviewed_by: reviewed_by,
      reviewed_at: Time.current
    )
    notify_submitter_of_review('in_review')

    create_audit_log!(
      reviewed_by: reviewed_by,
      action: :start_review
    )
  end

  def approve!(reviewed_by:)
    review!(status: 'approved', reviewed_by: reviewed_by)
  end

  def request_changes!(reviewed_by:, notes: nil)
    review!(status: 'changes_requested', reviewed_by: reviewed_by, notes: notes)
  end

  private

  def review!(status:, reviewed_by:, notes: nil)
    update!(
      status: status,
      reviewed_at: Time.current,
      reviewed_by: reviewed_by,
      review_notes: notes
    )

    notify_submitter_of_review(status)

    create_audit_log!(
      reviewed_by: reviewed_by,
      action: status.to_sym
    )
  end

  def approve_company_records
    CompanyApprovalJob.perform_later(company_id)
  end

  def notify_submitter_of_review(status)
    company.owned_by
    message = if status === 'in_review'
                "The review of company #{company.name} is currently in progress"
              else
                "Company #{company.name} has been #{status.humanize.titleize} by Greenroom"
              end

    NotificationBroadcastService.broadcast_company_status_update(
      company: company,
      message: message,
      payload: {
        company_id: company.id,
        type: 'company_review_status_updated',
        id: SecureRandom.uuid,
        status: status,
        reviewed_by: reviewed_by.full_name,
        reviewed_at: reviewed_at,
        review_notes: review_notes
      }
    )
  end

  def create_audit_log!(reviewed_by:, action:)
    AuditLogService.create_log(
      entity_type: 'CompanyReview',
      entity_id: id,
      action: action,
      changed_by: reviewed_by.id,
      change_details: {
        company_name: company.name,
        approval_status: {
          old: status_before_last_save&.capitalize || 'Pending',
          new: status.capitalize
        },
        reviewed_by: reviewed_by.full_name,
        submitted_by: company.owned_by.full_name,
        review_notes: review_notes
      }
    )
  end
end
