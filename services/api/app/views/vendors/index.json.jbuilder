json.array! @vendors do |vendor|
  json.id vendor.id
  json.name vendor.name
  json.vendor_category vendor.vendor_category
  json.payment_terms vendor.payment_terms
  json.tax_form_type vendor.tax_form_type
  json.email vendor.email
  json.vendorable_type vendor.vendorable_type
  json.vendorable do
    json.id vendor.vendorable.id
    if vendor.individual?
      json.first_name vendor.vendorable.first_name
      json.last_name vendor.vendorable.last_name
    else
      json.company_name vendor.vendorable.company_name
      json.fein vendor.vendorable.fein
    end
    json.email vendor.vendorable.email
  end
end
