json.status 'success'
json.message 'Payees retrieved successfully'

json.payees @payees do |payee|
  json.id payee.id
  json.payee_type payee.payee_type
  json.payable_type payee.payable_type
  json.ext_api_id payee.ext_api_id
  json.payable_id payee.payable_id
  json.is_rep payee.is_rep
  json.job_start_date payee.job_start_date
  json.job_end_date payee.job_end_date
  json.i9_data payee.i9_data
  json.validation_document_url payee.validation_document.attached? ? rails_blob_url(payee.validation_document) : nil
  json.onboarded payee.onboarded
  json.onboarding_status_details payee.onboarding_status_details
  json.work_location_id payee.work_location_id
  json.created_at payee.created_at

  # Include union transition acknowledgment if present or if union transition status is pending
  if payee.union_transition_acknowledgment.present? && @company.union_transition_status == 'pending'
    json.union_transition_acknowledgment do
      json.id payee.union_transition_acknowledgment.id
      json.acknowledged payee.union_transition_acknowledgment.acknowledged
      json.acknowledged_at payee.union_transition_acknowledgment.acknowledged_at
      json.acknowledged_by_id payee.union_transition_acknowledgment.acknowledged_by_id
      if payee.union_transition_acknowledgment.acknowledged_by.present?
        json.acknowledged_by do
          json.id payee.union_transition_acknowledgment.acknowledged_by.id
          json.first_name payee.union_transition_acknowledgment.acknowledged_by.first_name
          json.last_name payee.union_transition_acknowledgment.acknowledged_by.last_name
          json.email payee.union_transition_acknowledgment.acknowledged_by.email
        end
      end
    end
  elsif @company.union_transition_status == 'stable'
    json.union_transition_acknowledgment nil
  end

  # Include work location if present
  if payee.work_location.present?
    json.work_location do
      json.id payee.work_location.id
      json.name payee.work_location.name
      json.description payee.work_location.description
      json.full_address payee.work_location.full_address
    end
  end

  # Include tax profiles if present
  if payee.tax_profiles.active.any?
    json.tax_profiles payee.tax_profiles.active do |tax_profile|
      json.id tax_profile.id
      json.jurisdiction tax_profile.jurisdiction
      json.ext_api_id tax_profile.ext_api_id
      json.form_url tax_profile.form_url
      json.form_parameters tax_profile.form_parameters
      json.form_data tax_profile.form_data
      json.active tax_profile.active
      json.created_at tax_profile.created_at
      json.updated_at tax_profile.updated_at
    end
  end

  # Include payment config if present
  if payee.payment_config.present?
    json.payment_config do
      json.id payee.payment_config.id
      json.payment_method payee.payment_config.payment_method
      json.bank_name payee.payment_config.bank_name
      json.routing_number payee.payment_config.routing_number
      json.bank_account_number payee.payment_config.bank_account_number
      json.account_holder_name payee.payment_config.account_holder_name

      if payee.payment_config.mailing_address.present?
        json.mailing_address do
          json.id payee.payment_config.mailing_address.id
          json.address_type payee.payment_config.mailing_address.address_type
          json.address_line_1 payee.payment_config.mailing_address.address_line_1
          json.address_line_2 payee.payment_config.mailing_address.address_line_2
          json.city payee.payment_config.mailing_address.city
          json.state payee.payment_config.mailing_address.state
          json.zip_code payee.payment_config.mailing_address.zip_code
          json.country payee.payment_config.mailing_address.country
        end
      end
    end
  end

  # Handle different payable types
  if payee.payable.instance_of?(CompanyMember)
    json.user_profile payee.payable.profile
    json.email payee.payable.profile.email
    json.name "#{payee.payable.profile.first_name} #{payee.payable.profile.last_name}"
    json.addresses payee.payable.profile.addresses
    json.job_title payee.internal_payee_engagement&.payee_union_config&.job_title&.name
  elsif payee.payable.instance_of?(ExternalCompanyMember)
    json.business_profile payee.payable.business_profile if payee.payable.business_profile.present?
    json.user_profile payee.payable.user_profile if payee.payable.user_profile.present?
    json.email payee.payable.business_profile&.email
    json.name payee.payable.user_profile ? "#{payee.payable.user_profile.first_name} #{payee.payable.user_profile.last_name}" : payee.payable.business_profile&.company_name
    json.addresses(payee.payable.business_profile&.addresses || [])
    json.loanout_addresses(payee.payable.user_profile&.addresses || [])
    json.job_title payee.payable.access_role if payee.payable.respond_to?(:access_role) && payee.payable.access_role.present?
  end

  # Include engagement information if employee
  if (payee.employee? || payee.loanout?) && payee.internal_payee_engagement.present?
    engagement = payee.internal_payee_engagement
    json.engagement do
      json.id engagement.id
      json.benefits engagement.benefits

      # Get union config based on company union transition status
      union_config = if @company.union_transition_status == 'stable'
                       PayeeUnionConfig.kept.where(internal_payee_engagement_id: engagement.id).active_records.first
                     else
                       engagement.payee_union_config
                     end

      if union_config.present?
        json.union_config do
          json.id union_config.id
          json.union_association_id union_config.union_association_id
          json.union_name union_config.union_association&.name
          json.job_title_id union_config.job_title_id
          json.job_title union_config.job_title&.name
          json.is_union_member union_config.is_union_member
          json.role union_config.role
          json.department union_config.department
        end
      end

      json.representatives engagement.representatives.kept if engagement.representatives.kept.any?

      # Filter pay rates based on company union transition status
      payee_rates = if @company.union_transition_status == 'stable'
                      engagement.payee_pay_rates.kept.active_records
                    else
                      engagement.payee_pay_rates.kept
                    end

      json.payee_rates payee_rates if payee_rates.any?

      # Filter adjustments based on company union transition status
      payee_adjustments = if @company.union_transition_status == 'stable'
                            engagement.payee_adjustments.kept.active_records
                          else
                            engagement.payee_adjustments.kept
                          end

      json.payee_adjustments payee_adjustments if payee_adjustments.any?

      if engagement.payee_child_trust_config.present?
        json.child_trust engagement.payee_child_trust_config
        json.child_trust_payment_config engagement.payee_child_trust_config.payment_config if engagement.payee_child_trust_config.payment_config.present?
      end
    end
  end
end

json.pagination do
  json.count @pagy.count
  json.page @pagy.page
  json.per_page @pagy.limit
  json.pages @pagy.pages
  json.has_next @pagy.next.present?
  json.has_prev @pagy.prev.present?
  json.tab_counts @tab_counts
end
