json.tax_filing do
  json.id @tax_filing.id
  json.company_id @tax_filing.company_id
  json.filing_type @tax_filing.filing_type
  json.due_at @tax_filing.due_at
  json.created_at @tax_filing.created_at
  json.updated_at @tax_filing.updated_at
end
