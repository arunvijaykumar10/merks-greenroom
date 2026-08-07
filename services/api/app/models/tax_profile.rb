class TaxProfile < ApplicationRecord
  belongs_to :payee

  validates :ext_api_id, presence: true

  scope :active, -> { where(active: true) }
end
