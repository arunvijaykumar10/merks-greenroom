json.tax_filings @tax_filings do |tax_filing|
  json.id tax_filing.id
  json.company_id tax_filing.company_id
  json.filing_type tax_filing.filing_type
  json.filing_data tax_filing.filing_data
  json.created_at tax_filing.created_at
  json.updated_at tax_filing.updated_at
end
