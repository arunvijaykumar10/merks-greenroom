class CompanyTaxParameter < ApplicationRecord
  belongs_to :company

  validates :ext_api_id, presence: true
  validates :tax_param_value, presence: true
end
