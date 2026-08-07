class Notification < ApplicationRecord
  belongs_to :user_profile

  validates :message, presence: true

  scope :unread, -> { where(read_at: nil) }
  scope :read, -> { where.not(read_at: nil) }
  scope :by_type, ->(type) { where(notification_type: type) }
  scope :by_company, ->(company_id) { where(company_id: company_id) }

  def read?
    read_at.present?
  end

  def unread?
    !read?
  end

  def mark_as_read!
    update(read_at: Time.current) unless read?
  end
end
