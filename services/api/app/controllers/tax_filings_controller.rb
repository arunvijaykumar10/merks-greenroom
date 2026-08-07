class TaxFilingsController < ApplicationController
  include SecureParams

  before_action :set_company

  def index
    @tax_filings = policy_scope(@company.tax_filings)
    authorize @tax_filings
  end

  private

  def set_company
    company_id = validate_and_convert_id(:company_id)
    return unless company_id

    @company = Company.find(company_id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end
end
