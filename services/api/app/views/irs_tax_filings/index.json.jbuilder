json.status 'success'
json.message 'IRS tax filings retrieved successfully'

json.data @irs_tax_filings do |filing|
  json.id filing.id
  json.year filing.year
  json.quarter filing.quarter
  json.status filing.status
  json.payees_count filing.payees_count
  json.filed_on filing.filed_on
  json.submission_date filing.submission_date
  json.tax_form do
    json.id filing.tax_form.id
    json.name filing.tax_form.name
    json.frequency filing.tax_form.frequency
    json.jurisdiction do
      json.id filing.tax_form.jurisdiction.id
      json.name filing.tax_form.jurisdiction.name
      json.jurisdiction_type filing.tax_form.jurisdiction.jurisdiction_type
    end
  end
end
