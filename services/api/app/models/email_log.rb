class EmailLog < ApplicationRecord
  belongs_to :payee

  enum :status, { pending: 0, sent: 1, failed: 2, revoked: 3 }

  validates :recipient_email, presence: true
  validates :subject, presence: true
  validates :message_id, uniqueness: true, allow_nil: true

  scope :recent, -> { order(created_at: :desc) }

  def revoke!
    update!(status: :revoked, revoked_at: Time.current)
  end

  def can_revoke?
    sent? && revoked_at.nil?
  end
end
