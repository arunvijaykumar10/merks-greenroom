json.status 'success'
json.message 'Payee retrieved successfully'

json.data do
  json.payee do
    json.id @payee.id
    json.payee_type @payee.payee_type
    json.ext_api_id @payee.ext_api_id
    json.payable_type @payee.payable_type
    json.payable_id @payee.payable_id
    json.is_rep @payee.is_rep
    json.job_start_date @payee.job_start_date
    json.job_end_date @payee.job_end_date
    json.onboarding_status_details @payee.onboarding_status_details

    json.i9_data do
      json.merge! @payee.i9_data if @payee.i9_data.present?
      json.created_at @payee.created_at
    end
    json.validation_document_url @payee.validation_document.attached? ? rails_blob_url(@payee.validation_document) : nil
    json.onboarded @payee.onboarded

    # Include work location if present
    if @payee.work_location.present?
      json.work_location do
        json.id @payee.work_location.id
        json.name @payee.work_location.name
        json.description @payee.work_location.description
        json.full_address @payee.work_location.full_address
      end
    end

    if @payee.is_rep
      json.represented_payees Representative.kept.where(payee: @payee).includes(internal_payee_engagement: { payee: :payable }) do |rep|
        represented_payee = rep.internal_payee_engagement.payee
        json.id represented_payee.id
        json.name case represented_payee.payable_type
                  when 'CompanyMember'
                    "#{represented_payee.payable.profile.first_name} #{represented_payee.payable.profile.last_name}"
                  when 'ExternalCompanyMember'
                    represented_payee.payable.user_profile ? "#{represented_payee.payable.user_profile.first_name} #{represented_payee.payable.user_profile.last_name}" : represented_payee.payable.business_profile&.company_name
                  end
        json.email case represented_payee.payable_type
                   when 'CompanyMember'
                     represented_payee.payable.profile.email
                   when 'ExternalCompanyMember'
                     represented_payee.payable.user_profile&.email || represented_payee.payable.business_profile&.email
                   end
        json.representative_type rep.representative_type
        json.onboarded represented_payee.onboarded
        json.is_authorized rep.authorized_to_act
        json.has_check_authorization rep.check_authorization_received
        json.fee_performance_percentage rep.fee_performance_percentage
        json.fee_rehearsal_percentage rep.fee_rehearsal_percentage
      end
    end

    # Include onboarding documents
    if @payee.documents.payee_tax_forms.kept.any?
      json.onboarding_documents @payee.documents.payee_tax_forms.kept do |document|
        json.document_category document.document_category
        json.document_type document.document_type
        json.title document.title
        json.signed_at document.signed_at
        json.uploaded_by do
          if document.uploaded_by
            json.id document.uploaded_by.id
            json.name document.uploaded_by.full_name
          end
        end
        json.file_url document.file.attached? ? url_for(document.file) : nil
        json.created_at document.created_at
        json.updated_at document.updated_at
        json.extract! document, *document.attributes.keys
      end
    end

    # Include union transition acknowledgment if present or if union transition status is pending
    if @payee.union_transition_acknowledgment.present? && @company.union_transition_status == 'pending'
      json.union_transition_acknowledgment do
        json.id @payee.union_transition_acknowledgment.id
        json.acknowledged @payee.union_transition_acknowledgment.acknowledged
        json.acknowledged_at @payee.union_transition_acknowledgment.acknowledged_at
        json.acknowledged_by_id @payee.union_transition_acknowledgment.acknowledged_by_id
        if @payee.union_transition_acknowledgment.acknowledged_by.present?
          json.acknowledged_by do
            json.id @payee.union_transition_acknowledgment.acknowledged_by.id
            json.first_name @payee.union_transition_acknowledgment.acknowledged_by.first_name
            json.last_name @payee.union_transition_acknowledgment.acknowledged_by.last_name
            json.email @payee.union_transition_acknowledgment.acknowledged_by.email
          end
        end
      end
    elsif @company.union_transition_status == 'stable'
      json.union_transition_acknowledgment nil
    end

    # Include tax profiles if present
    if @payee.tax_profiles.active.any?
      json.tax_profiles @payee.tax_profiles.active do |tax_profile|
        json.id tax_profile.id
        json.jurisdiction tax_profile.jurisdiction
        json.ext_api_id tax_profile.ext_api_id
        json.form_url tax_profile.form_url
        json.form_parameters tax_profile.form_parameters
        json.active tax_profile.active
        json.form_data tax_profile.form_data
      end
    end

    # Include payment config if present
    if @payee.payment_config.present?
      json.payment_config do
        json.id @payee.payment_config.id
        json.payment_method @payee.payment_config.payment_method
        json.bank_name @payee.payment_config.bank_name
        json.routing_number @payee.payment_config.routing_number
        json.account_type @payee.payment_config.account_type
        json.bank_account_number @payee.payment_config.bank_account_number
        json.account_holder_name @payee.payment_config.account_holder_name

        if @payee.payment_config.mailing_address.present?
          json.mailing_address do
            json.id @payee.payment_config.mailing_address.id
            json.address_type @payee.payment_config.mailing_address.address_type
            json.address_line_1 @payee.payment_config.mailing_address.address_line_1
            json.address_line_2 @payee.payment_config.mailing_address.address_line_2
            json.city @payee.payment_config.mailing_address.city
            json.state @payee.payment_config.mailing_address.state
            json.zip_code @payee.payment_config.mailing_address.zip_code
            json.country @payee.payment_config.mailing_address.country
          end
        end
      end
    end

    # Handle different payable types
    if @payee.payable.instance_of?(CompanyMember)
      json.user_profile @payee.payable.profile
      json.email @payee.payable.profile.email
      json.name "#{@payee.payable.profile.first_name} #{@payee.payable.profile.last_name}"
      json.addresses @payee.payable.profile.addresses
      json.job_title @payee.payable.access_role
    elsif @payee.payable.instance_of?(ExternalCompanyMember)
      if @payee.payable.business_profile.present?
        json.business_profile do
          json.extract! @payee.payable.business_profile, :id, :company_name, :fein, :email, :discarded_at, :created_at,
                        :updated_at
          if @payee.payable.business_profile.primary_contact
            json.primary_contact do
              json.extract! @payee.payable.business_profile.primary_contact, :id, :first_name, :last_name, :email
            end
          end
        end
      end
      json.user_profile @payee.payable.user_profile if @payee.payable.user_profile.present?
      json.email @payee.payable.business_profile&.email
      json.name @payee.payable.user_profile ? "#{@payee.payable.user_profile.first_name} #{@payee.payable.user_profile.last_name}" : @payee.payable.business_profile&.company_name
      json.addresses(@payee.payable.business_profile&.addresses || [])
      json.loanout_addresses(@payee.payable.user_profile&.addresses || [])
      json.job_title @payee.payable.access_role if @payee.payable.respond_to?(:access_role)
    end
  end

  if @engagement
    json.engagement do
      json.id @engagement.id
      json.benefits @engagement.benefits

      union_configs = PayeeUnionConfig.kept.where(internal_payee_engagement_id: @engagement.id)
      # Filter union configs based on company union transition status
      if @company.union_transition_status == 'stable'
        union_configs = union_configs.active_records
      end

      if union_configs.any?
        json.union_config union_configs do |union_config|
          json.id union_config.id
          json.union_association_id union_config.union_association_id
          json.union_name union_config.union_association&.name
          json.job_title_id union_config.job_title_id
          json.effective_start_date union_config.effective_start_date
          json.effective_end_date union_config.effective_end_date
          json.job_title union_config.job_title&.name
          json.is_union_member union_config.is_union_member
          json.role union_config.role
          json.department union_config.department
        end
      end

      if @engagement.representatives.kept.any?
        json.representatives @engagement.representatives.kept, partial: 'representatives/representative',
                                                               as: :representative
      end

      # Filter pay rates based on company union transition status
      payee_rates = if @company.union_transition_status == 'stable'
                      @engagement.payee_pay_rates.kept.active_records
                    else
                      @engagement.payee_pay_rates.kept
                    end

      json.payee_rates payee_rates if payee_rates.any?

      # Filter adjustments based on company union transition status
      payee_adjustments = if @company.union_transition_status == 'stable'
                            @engagement.payee_adjustments.kept.active_records
                          else
                            @engagement.payee_adjustments.kept
                          end

      json.payee_adjustments payee_adjustments if payee_adjustments.any?

      if @engagement.payee_child_trust_config.present?
        json.child_trust @engagement.payee_child_trust_config
        child_trust_payment = @engagement.payee_child_trust_config.payment_config
        next if child_trust_payment.blank?

        json.child_trust_payment_config do
          json.merge! child_trust_payment.as_json
          mailing_addr = child_trust_payment.mailing_address
          next if mailing_addr.blank?

          json.mailing_address do
            json.extract! mailing_addr, :id, :address_type, :address_line_1, :address_line_2,
                          :city, :state, :zip_code, :country
          end
        end
      end
    end
  end
end
