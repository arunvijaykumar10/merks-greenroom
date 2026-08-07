json.status 'success'
json.message 'Companies retrieved successfully'

json.companies @companies do |company|
  json.extract! company, :id, :name, :code, :fein, :company_sub_type, :has_class_codes, :phone, :signature_type,
                :company_type, :approved, :suspended, :created_at, :updated_at, :ext_api_id
  json.owned_by company.owned_by.full_name

  json.tax_filings company.tax_filings do |tax_filing|
    json.extract! tax_filing, :id, :filing_type, :filing_data, :created_at, :updated_at
  end

  if Current.user_profile.admin? || Current.user_profile.super_admin?
    json.company_tax_parameters company.company_tax_parameters do |tax_param|
      json.extract! tax_param, :id, :ext_api_id, :tax_param_details, :tax_param_value
    end
  end

  if Current.user_profile.super_admin?
    # Super admin sees everything
    json.review_status company.company_review&.status
    json.submitted_at company.company_review&.submitted_at
    json.reviewed_at company.company_review&.reviewed_at
    json.reviewed_by company.company_review&.reviewed_by&.full_name
    json.review_notes company.company_review&.review_notes

    # Audit logs for super admin
    json.audit_logs company.audit_logs.recent.limit(10) do |log|
      json.extract! log, :id, :action, :changed_by, :created_at
      json.change_details log.change_details
    end
  elsif Current.user_profile.admin?
    # Admin sees basic review info for their companies
    json.review_status company.company_review&.status
    json.submitted_at company.company_review&.submitted_at
    json.reviewed_at company.company_review&.reviewed_at
  end
  # Payee sees only basic company info (no additional fields)
end

json.pagination do
  json.count @pagy.count
  json.page @pagy.page
  json.per_page @pagy.vars[:items]
  json.pages @pagy.pages
  json.has_next @pagy.next.present?
  json.has_prev @pagy.prev.present?
end
