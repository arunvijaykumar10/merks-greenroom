json.id internal_payee_engagement.id
json.payee_id internal_payee_engagement.payee_id
json.benefits internal_payee_engagement.benefits
json.created_at internal_payee_engagement.created_at
json.updated_at internal_payee_engagement.updated_at

# Get union config based on company union transition status
union_config = internal_payee_engagement.union_config_for_date(Date.current)
if union_config.present?
  json.payee_union_config do
    json.id union_config.id
    json.union_association_id union_config.union_association_id
    json.job_title_id union_config.job_title_id
    json.is_union_member union_config.is_union_member
    json.role union_config.role
    json.department union_config.department
  end
end

if union_config&.union_association.present?
  json.union do
    json.id union_config.union_association.id
    json.union_name union_config.union_association.name
  end
end

if internal_payee_engagement.representatives.any?
  json.representatives internal_payee_engagement.representatives do |representative|
    json.id representative.id
    json.email representative.email
    json.representative_type representative.representative_type
    json.authorized_to_act representative.authorized_to_act
    json.check_authorization_received representative.check_authorization_received
    json.fee_rehearsal_percentage representative.fee_rehearsal_percentage
    json.fee_performance_percentage representative.fee_performance_percentage
  end
end

# Get pay rates based on company union transition status
company = internal_payee_engagement.payee.payable.company
pay_rates = if company.union_transition_status == 'stable'
              internal_payee_engagement.payee_pay_rates.active_records
            else
              internal_payee_engagement.payee_pay_rates
            end

if pay_rates.any?
  json.payee_pay_rates pay_rates do |rate|
    json.id rate.id
    json.amount rate.amount
    json.period rate.period
    json.cost_code rate.cost_code
    json.earning_code rate.earning_code
  end
end

# Get adjustments based on company union transition status
company = internal_payee_engagement.payee.payable.company
adjustments = if company.union_transition_status == 'stable'
                internal_payee_engagement.payee_adjustments.active_records
              else
                internal_payee_engagement.payee_adjustments
              end

if adjustments.any?
  json.payee_adjustments adjustments do |adjustment|
    json.id adjustment.id
    json.adjustment_type adjustment.adjustment_type
    json.category adjustment.category
    json.amount adjustment.amount
    json.frequency adjustment.frequency
  end
end

if internal_payee_engagement.payee_child_trust_config.present?
  json.payee_child_trust_config do
    json.id internal_payee_engagement.payee_child_trust_config.id
    json.trust_name internal_payee_engagement.payee_child_trust_config.trust_name
    json.beneficiary_name internal_payee_engagement.payee_child_trust_config.beneficiary_name
    json.trust_percentage internal_payee_engagement.payee_child_trust_config.trust_percentage
    json.effective_date internal_payee_engagement.payee_child_trust_config.effective_date
    json.termination_date internal_payee_engagement.payee_child_trust_config.termination_date

    if internal_payee_engagement.payee_child_trust_config.payment_config.present?
      json.payment_config do
        json.id internal_payee_engagement.payee_child_trust_config.payment_config.id
        json.payment_method internal_payee_engagement.payee_child_trust_config.payment_config.payment_method
        json.bank_name internal_payee_engagement.payee_child_trust_config.payment_config.bank_name
        json.routing_number internal_payee_engagement.payee_child_trust_config.payment_config.routing_number
        json.bank_account_number internal_payee_engagement.payee_child_trust_config.payment_config.bank_account_number
        json.account_holder_name internal_payee_engagement.payee_child_trust_config.payment_config.account_holder_name

        if internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.present?
          json.mailing_address do
            json.id internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.id
            json.address_type internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.address_type
            json.address_line_1 internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.address_line_1
            json.address_line_2 internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.address_line_2
            json.city internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.city
            json.state internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.state
            json.zip_code internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.zip_code
            json.country internal_payee_engagement.payee_child_trust_config.payment_config.mailing_address.country
          end
        end
      end
    end
  end
end
