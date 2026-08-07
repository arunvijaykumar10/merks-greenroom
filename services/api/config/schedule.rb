# Use this file to easily define all of your cron jobs.
# Learn more: http://github.com/javan/whenever

# Set environment variables
set :environment, ENV['RAILS_ENV'] || 'development'
set :output, "#{path}/log/cron.log"

# Send payroll schedule reminders every Monday at 12:05 AM
every :monday, at: '12:05 am' do
  rake 'payroll:send_schedule_reminders'
end

# Example of how to run in production:
# Add to crontab: 5 0 * * 1 cd /path/to/greenroom/services/api && bundle exec rails payroll:send_schedule_reminders RAILS_ENV=production
