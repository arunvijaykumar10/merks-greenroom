class SyncTaxFilingJob < ApplicationJob
  queue_as :default

  def perform
    Company.where.not(ext_api_id: nil).find_each do |company|
      sync_company_filings(company)
    end
  end

  private

  def sync_company_filings(company)
    service = CheckHqCompanyService.new
    response = service.get_filings(company.ext_api_id)
    return unless response[:success] && response[:data]['results']

    response[:data]['results'].each do |filing|
      tax_filing = TaxFiling.find_or_initialize_by(
        ext_api_id: filing['id'],
        company: company
      )

      tax_filing.assign_attributes(
        filing_type: filing['period'],
        filing_data: filing
      )

      tax_filing.save!
    end
  rescue StandardError => e
    Rails.logger.error "Failed to sync filings for company #{company.id}: #{e.message}"
  end
end
