# Set test environment before loading Rails
require 'simplecov'

# Load Ruby 3.4 compatibility patches BEFORE loading Rails/RSpec
# This must happen before 'require rspec/rails' to patch ActionView::Template::Handlers::ERB::ENCODING_FLAG
require_relative 'support/ruby_3_4_compatibility'

require 'factory_bot_rails'
require 'shoulda/matchers'
require 'rspec/rails'
require 'spec_helper'
require 'dotenv'
require 'database_cleaner/active_record'
require_relative '../app/models/current'
require_relative '../config/environment'

ENV['RAILS_ENV'] ||= 'test'
SimpleCov.start 'rails' do
  track_files '{app,lib}/**/*.rb'
end

# This file is copied to spec/ when you run 'rails generate rspec:install'

# Load environment variables from .env.test
Dotenv.load('.env.test')

# Prevent database truncation if the environment is production
# abort('The Rails environment is running in production mode!') if Rails.env.production?

# Explicitly require Current class for tests
# Uncomment the line below in case you have `--require rails_helper` in the `.rspec` file
# that will avoid rails generators crashing because migrations haven't been run yet
# return unless Rails.env.test?
# Add additional requires below this line. Rails is not loaded until this point!

# Requires supporting ruby files with custom matchers and macros, etc, in
# spec/support/ and its subdirectories. Files matching `spec/**/*_spec.rb` are
# run as spec files by default. This means that files in spec/support that end
# in _spec.rb will both be required and run as specs, causing the specs to be
# run twice. It is recommended that you do not name files matching this glob to
# end with _spec.rb. You can configure this pattern with the --pattern
# option on the command line or in ~/.rspec, .rspec or `.rspec-local`.
#
# The following line is provided for convenience purposes. It has the downside
# of increasing the boot-up time by auto-requiring all files in the support
# directory. Alternatively, in the individual `*_spec.rb` files, manually
# require only the support files necessary.
#
Rails.root.glob('spec/support/**/*.rb').each { |f| require f }

# Checks for pending migrations and applies them before tests are run.
# If you are not using ActiveRecord, you can remove these lines.
# begin
#   ActiveRecord::Migration.maintain_test_schema!
# rescue ActiveRecord::PendingMigrationError => e
#   abort e.to_s.strip
# end

RSpec.configure do |config|
  # Remove this line if you're not using ActiveRecord or ActiveRecord fixtures
  # config.fixture_path = "#{::Rails.root}/spec/fixtures"

  # Disable transactional fixtures - database_cleaner will handle cleanup
  config.use_transactional_fixtures = false

  # Configure database_cleaner
  config.before(:suite) do
    # Clean database once at start, with retry logic for deadlocks

    DatabaseCleaner.clean_with(:truncation)
  rescue ActiveRecord::Deadlocked
    # Retry once if deadlock occurs
    sleep 1
    DatabaseCleaner.clean_with(:deletion)
  end

  config.before do |example|
    # Use transaction strategy for most specs (fast)
    DatabaseCleaner.strategy = :transaction

    # Use truncation for specs that don't work with transactions
    # (e.g., specs using multiple database connections or JavaScript)
    if example.metadata[:js] || example.metadata[:truncation]
      DatabaseCleaner.strategy = :truncation
    end

    DatabaseCleaner.start
  end

  config.after do
    DatabaseCleaner.clean
  end

  # You can uncomment this line to turn off ActiveRecord support entirely.
  # config.use_active_record = false

  # RSpec Rails can automatically mix in different behaviours to your tests
  # based on their file location, for example enabling you to call `get` and
  # `post` in specs under `spec/controllers`.
  #
  # You can disable this behaviour by removing the line below, and instead
  # explicitly tag your specs with their type, e.g.:
  #
  #     RSpec.describe UsersController, type: :controller do
  #       # ...
  #     end
  #
  # The different available types are documented in the features, such as in
  # https://rspec.info/features/6-0/rspec-rails
  config.infer_spec_type_from_file_location!

  # Filter lines from Rails gems in backtraces.
  config.filter_rails_from_backtrace!
  # arbitrary gems may also be filtered via:
  # config.filter_gems_from_backtrace("gem name")

  # Include FactoryBot methods
  config.include FactoryBot::Syntax::Methods
end

# Configure shoulda-matchers
Shoulda::Matchers.configure do |config|
  config.integrate do |with|
    with.test_framework :rspec
    with.library :rails
  end
end
