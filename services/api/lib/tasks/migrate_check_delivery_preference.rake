namespace :data do
  desc 'Migrate check_delivery_preference from boolean to text values'
  task migrate_check_delivery_preference: :environment do
    puts 'Starting migration of check_delivery_preference values...'

    updated_count = 0
    PayrollConfig.where.not(check_delivery_preference: [nil, '']).find_each do |config|
      old_value = config.check_delivery_preference
      new_value = case old_value
                  when true, 'true', 't'
                    'Send directly to beneficiaries'
                  when false, 'false', 'f'
                    "Send to employer's registered address"
                  else
                    old_value # Keep existing text values
                  end

      if old_value == new_value
        puts "PayrollConfig #{config.id}: Already correct - '#{old_value}'"
      else
        config.update_column(:check_delivery_preference, new_value)
        puts "Updated PayrollConfig #{config.id}: '#{old_value}' -> '#{new_value}'"
        updated_count += 1
      end
    end

    puts "Migration completed! Updated #{updated_count} records."
  end
end
