json.status 'success'
json.message 'Payee retrived successfully'

json.data do
  json.payee do
    json.id @payee.id
    json.payee_type @payee.payee_type
    json.payable_type @payee.payable_type
    json.payable_id @payee.payable_id
    json.job_start_date @payee.job_start_date
    json.job_end_date @payee.job_end_date
    json.i9_data @payee.i9_data
    json.validation_document_url @payee.validation_document.attached? ? rails_blob_url(@payee.validation_document) : nil
    json.tax_profile @payee.tax_profile if @payee.tax_profile.present?
    json.payment_config @payee.payment_config if @payee.payment_config.present?
    json.onboarded @payee.onboarded

    if @payee.onboarding_documents.any?
      json.onboarding_documents @payee.onboarding_documents do |doc|
        json.id doc.id
        json.document_type doc.document_type
        json.title doc.title
        json.signed_at doc.signed_at
        json.uploaded_by doc.uploaded_by&.id
        json.file_url doc.file.attached? ? rails_blob_url(doc.file) : nil
      end
    end

    # Handle different payable types
    if @payee.payable.instance_of?(CompanyMember)
      json.user_profile @payee.payable.profile
      json.email @payee.payable.profile.email
      json.name "#{@payee.payable.profile.first_name} #{@payee.payable.profile.last_name}"
      json.addresses @payee.payable.profile.addresses
    elsif @payee.payable.instance_of?(ExternalCompanyMember)
      json.business_profile @payee.payable.business_profile if @payee.payable.business_profile.present?
      json.user_profile @payee.payable.user_profile if @payee.payable.user_profile.present?
      json.email @payee.payable.user_profile&.email || @payee.payable.business_profile&.email
      json.name @payee.payable.user_profile ? "#{@payee.payable.user_profile.first_name} #{@payee.payable.user_profile.last_name}" : @payee.payable.business_profile&.company_name
      json.addresses(@payee.payable.user_profile&.addresses || @payee.payable.business_profile&.addresses || [])
    end
  end
  if @engagement
    json.engagement do
      # Get union config based on company union transition status
      union_config = @engagement.union_config_for_date(Date.current)
      json.union_config union_config if union_config.present?

      json.benefits @engagement.benefits if @engagement.benefits.present?
      json.representatives @engagement.representatives if @engagement.representatives.any?
      # Filter adjustments based on company union transition status
      company = @payee.payable.company
      payee_adjustments = if company.union_transition_status == 'stable'
                            @engagement.payee_adjustments.active_records
                          else
                            @engagement.payee_adjustments
                          end
      json.payee_adjustments payee_adjustments if payee_adjustments.any?

      # Filter pay rates based on company union transition status
      company = @payee.payable.company
      payee_rates = if company.union_transition_status == 'stable'
                      @engagement.payee_pay_rates.active_records
                    else
                      @engagement.payee_pay_rates
                    end
      json.payee_rates payee_rates if payee_rates.any?

      json.child_trust @engagement.payee_child_trust_config if @engagement.payee_child_trust_config.present?
      json.child_trust_payment_config @engagement.payee_child_trust_config.payment_config if @engagement.payee_child_trust_config&.payment_config.present?
    end
  end
end
