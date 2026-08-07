if @payee_child_trust_config.present?
  json.partial! 'payee_child_trust_configs/payee_child_trust_config',
                payee_child_trust_config: @payee_child_trust_config
else
  json.nil!
end
