require 'mock_redis'

if Rails.env.test?
  # Create a shared MockRedis instance
  MOCK_REDIS = MockRedis.new

  # Add missing methods to MockRedis for ActionCable
  class MockRedis
    def publish(_channel, _message)
      # Mock publish method - just return 0 (number of subscribers)
      0
    end
  end

  # Configure ActiveJob to use test adapter
  ActiveJob::Base.queue_adapter = :test

  # Configure Sidekiq to use MockRedis
  if defined?(Sidekiq)
    # Override Redis connection in Sidekiq
    module Sidekiq
      def self.redis
        if block_given?
          yield MOCK_REDIS
        else
          MOCK_REDIS
        end
      end
    end
  end

  # Configure ActionCable to use MockRedis
  if defined?(ActionCable)
    ActionCable.server.config.cable = {
      'adapter' => 'redis',
      'url' => 'redis://localhost:6379/1'
    }

    # Override Redis connection for ActionCable
    module ActionCable
      module SubscriptionAdapter
        class Redis < Base
          def redis_connection
            MOCK_REDIS
          end
        end
      end
    end
  end
end
