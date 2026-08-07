Rails.logger.debug 'Seeding boilerplate cost codes...'

begin
  cost_codes = CompanyCostCodeConfig.update_boilerplate
  Rails.logger.debug { "Boilerplate cost codes created. Total: #{cost_codes.size}" }
rescue StandardError => e
  Rails.logger.debug { "Error creating cost codes: #{e.message}" }
end

Rails.logger.debug 'Cost code seeding completed!'
