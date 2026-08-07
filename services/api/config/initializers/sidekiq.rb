# config/initializers/sidekiq.rb
redis_config = {
  host: ENV.fetch('GR_REDIS_SIDEKIQ_HOST', 'localhost'),
  port: ENV.fetch('GR_REDIS_SIDEKIQ_PORT', '6379'),
  db: ENV.fetch('GR_REDIS_SIDEKIQ_DB', '1')
}

Sidekiq.configure_server do |config|
  config.redis = redis_config
end

Sidekiq.configure_client do |config|
  config.redis = redis_config
end

# Schedule jobs
if defined?(Sidekiq::Cron::Job)
  # Prepay reminders: December 5th at 12:05 AM
  Sidekiq::Cron::Job.create(
    name: 'Prepay Reminders',
    cron: '5 0 5 12 *',
    class: 'PrePayReminderJob'
  )

  # Payroll schedule reminders: Monday at 12:05 AM
  Sidekiq::Cron::Job.create(
    name: 'Payroll Schedule Reminders',
    cron: '5 0 * * 1',
    class: 'PayrollScheduleReminderJob'
  )

  # Sync tax filings: Daily at 2:00 AM
  Sidekiq::Cron::Job.create(
    name: 'Sync Tax Filings',
    cron: '0 2 * * *',
    class: 'SyncTaxFilingJob'
  )
end
