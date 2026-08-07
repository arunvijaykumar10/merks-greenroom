# frozen_string_literal: true

module Aea
  class ProductionParser < BaseParser
    def weekly_minimum(level: nil)
      case level.to_s.downcase
      when 'dramatic'
        rule_data['Weekly Minimum (Dramatic)']&.to_f
      when 'musical'
        rule_data['Weekly Minimum (Musical)']&.to_f
      else
        # Default to Musical, fall back to Dramatic
        rule_data['Weekly Minimum (Musical)']&.to_f ||
          rule_data['Weekly Minimum (Dramatic)']&.to_f
      end
    end

    def non_weekly_compensation
      rule_data['Non-Weekly Compensation'] || {}
    end
  end
end
