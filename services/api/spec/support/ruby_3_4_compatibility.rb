# frozen_string_literal: true

# Ruby 3.4+ compatibility patch for Rails 8.1.1
# ERB::ENCODING_FLAG was removed in Ruby 3.4 but Rails ActionView still references it
# NOTE: The main fix is in spec/spec_helper.rb which runs first
# This file provides additional compatibility shims for Rails 8

require 'erb'
require 'active_support/lazy_load_hooks'

# Restore ERB::ENCODING_FLAG constant for Rails compatibility
# This constant was used to detect encoding directives in ERB templates
# Format: <%= coding: utf-8 %> or <%= -*- coding: utf-8 -*- %>
class ERB
  ENCODING_FLAG = '-*-' unless const_defined?(:ENCODING_FLAG)
end

# NOW we can safely load ActionView
require 'action_controller'
require 'action_view'

ActiveSupport.on_load(:action_view) do
  # This runs after ActionView is loaded
end

# Rails 8+ removed ActionController::TestCase and ActionView::TestCase
# in favor of ActionDispatch::IntegrationTest
# Add compatibility shims for older gems that might reference them

unless ActionController.const_defined?(:TestCase)
  module ActionController
    class TestCase < ActiveSupport::TestCase
      # Empty shim class for compatibility
    end
  end
end

unless ActionView.const_defined?(:TestCase)
  module ActionView
    class TestCase < ActiveSupport::TestCase
      # Empty shim class for compatibility
    end
  end
end

# Rails 8+ changed template handler registration
# Multiple gems still use removed methods
# Since this is an API-only app, we don't need view templates for tests
# Add no-op shims to prevent crashes during initialization
module ActionView
  class Template
    def self.register_template_handler(extension, handler = nil, &)
      # No-op for test environment - view templates not needed for API tests
    end

    def self.handler_for_extension(_extension)
      # No-op for test environment - dependency tracking not needed for API tests
      nil
    end

    module Handlers
      # Rails 8 removed extensions method
      def self.extensions
        []
      end
    end
  end
end

# Rails 8 + RSpec compatibility: Fix ActiveRecord::TestFixtures calling 'name' which conflicts with RSpec DSL
# The issue is that TestFixtures#run_in_transaction? calls 'name' which RSpec intercepts
module ActiveRecord
  module TestFixtures
    def run_in_transaction?
      # Use self.class.name instead of name to avoid RSpec DSL conflict
      use_transactional_tests && !self.class.name.nil? && !self.class.name.empty?
    end
  end
end

# Add fixture-related methods to RSpec::Core::ExampleGroup for Rails 8 compatibility
# These are needed when config.use_transactional_fixtures = true even without ActiveRecord::TestFixtures
# Since tests use FactoryBot instead of fixtures, these are no-op implementations
module RSpec
  module Core
    class ExampleGroup
      class << self
        attr_writer :fixture_paths, :use_transactional_tests, :use_instantiated_fixtures, :pre_loaded_fixtures, :fixture_table_names

        def fixture_paths
          @fixture_paths ||= []
        end

        def use_transactional_tests
          @use_transactional_tests.nil? || @use_transactional_tests
        end

        def use_instantiated_fixtures
          @use_instantiated_fixtures || false
        end

        def pre_loaded_fixtures
          @pre_loaded_fixtures || false
        end

        def fixture_table_names
          @fixture_table_names ||= []
        end
      end

      delegate :use_transactional_tests, to: :class
    end
  end
end
