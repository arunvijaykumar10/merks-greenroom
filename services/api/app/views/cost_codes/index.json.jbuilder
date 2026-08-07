json.cost_codes @cost_code_config.data do |cost_code|
  json.partial! 'cost_codes/cost_code', cost_code: cost_code
end
