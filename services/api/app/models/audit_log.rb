class AuditLog < ApplicationRecord
  enum :action, {
    created: 0,
    updated: 1,
    approved: 2,
    rejected: 3,
    deleted: 4,
    submitted: 5,
    start_review: 6,
    changes_requested: 7
  }

  belongs_to :user, foreign_key: :changed_by, optional: true, class_name: 'UserProfile', primary_key: :id
  belongs_to :entity, polymorphic: true, optional: true

  validates :entity_type, :entity_id, :action, presence: true

  scope :recent, -> { order(created_at: :desc) }
  scope :for_entity, ->(entity_type, entity_id) { where(entity_type: entity_type, entity_id: entity_id) }

  def activity_message
    case entity_type
    when 'CompanyReview'
      company_review_message
    when 'Company'
      company_message
    when 'Payee'
      payee_message
    else
      "#{entity_type} #{action.capitalize}"
    end
  end

  private

  def company_review_message
    company_name = change_details['company_name']
    case action
    when 'submitted'
      "#{company_name} Submitted for Review"
    when 'start_review'
      "#{company_name} Review Started"
    when 'approved'
      "#{company_name} Approved"
    when 'changes_requested'
      "#{company_name} Changes Requested"
    else
      "#{company_name} #{action}"
    end
  end

  def company_message
    if change_details['action'] == 'document_uploaded'
      company_name = change_details['company_name']
      company_prefix = company_name ? "#{company_name} - " : ''
      "#{company_prefix}Company Signature Uploaded"
    else
      "Company #{change_details['company_name']} is #{action.capitalize}"
    end
  end

  def payee_message
    company_name = change_details['company_name']
    company_prefix = company_name ? "#{company_name} - " : ''

    case change_details['action']
    when 'document_uploaded'
      payee_document_message(company_prefix)
    when 'tax_profile_created'
      "#{company_prefix} Payee Tax Profile Created"
    when 'payment_config_created', 'payment_config_updated'
      "#{company_prefix} Payee Payment Config #{action.capitalize}"
    when 'union_config_created'
      "#{company_prefix} Payee Union Config Created"
    when 'union_config_updated'
      "#{company_prefix} Payee Union Config Updated"
    else
      "#{company_prefix}Payee #{action.capitalize}"
    end
  end

  def payee_document_message(company_prefix)
    doc_type = change_details['document_type']&.humanize || 'document'
    "#{company_prefix} Payee #{doc_type} Uploaded"
  end
end
