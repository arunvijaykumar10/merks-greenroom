class DocumentSetting < ApplicationRecord
  belongs_to :company

  validates :name, :doc_type, presence: true
  validates :name, uniqueness: { scope: :company_id }
end
