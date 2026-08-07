class IrsTaxFilingsController < ApplicationController
  include SecureParams

  before_action :set_company

  def index
    @irs_tax_filings = policy_scope(IrsTaxFiling).where(company: @company)
    authorize @irs_tax_filings
    render :index
  end

  private

  def set_company
    id = validate_and_convert_id(:company_id)
    return unless id

    @company = Company.find(id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end
end
