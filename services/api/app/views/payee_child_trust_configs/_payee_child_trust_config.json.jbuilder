json.extract! payee_child_trust_config, :id, :trust_percentage, :trust_name, :beneficiary_name, :effective_date,
              :termination_date, :created_at, :updated_at

json.payment_config do
  if payee_child_trust_config.payment_config.present?
    json.id payee_child_trust_config.payment_config.id
    json.payment_method payee_child_trust_config.payment_config.payment_method

    if payee_child_trust_config.payment_config.payment_method == 'direct_deposit'
      json.bank_name payee_child_trust_config.payment_config.bank_name
      json.routing_number payee_child_trust_config.payment_config.routing_number
      json.bank_account_number payee_child_trust_config.payment_config.bank_account_number
      json.account_holder_name payee_child_trust_config.payment_config.account_holder_name
    elsif payee_child_trust_config.payment_config.payment_method == 'check' && payee_child_trust_config.payment_config.mailing_address.present?
      json.mailing_address do
        json.extract! payee_child_trust_config.payment_config.mailing_address,
                      :id, :address_type, :address_line_1, :address_line_2, :city, :state, :zip_code, :country
      end
    end
  else
    json.nil!
  end
end
