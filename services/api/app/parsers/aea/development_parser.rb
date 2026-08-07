# frozen_string_literal: true

module Aea
  class DevelopmentParser < BaseParser
    def weekly_minimum(level: nil)
      case level.to_s.downcase
      when /tier\s*-?\s*1/i, '1', 'tier 1'
        rule_data['Weekly Minimum (Tier - 1)']&.to_f
      when /tier\s*-?\s*2/i, '2', 'tier 2'
        rule_data['Weekly Minimum (Tier - 2)']&.to_f
      when /tier\s*-?\s*3/i, '3', 'tier 3'
        rule_data['Weekly Minimum (Tier - 3)']&.to_f
      else
        # Default to Tier 1
        rule_data['Weekly Minimum (Tier - 1)']&.to_f
      end
    end

    def salary_adjustments
      rule_data['Salary Adjustments'] || {}
    end

    def non_weekly_compensation
      {} # AEA Development has no non-weekly compensation
    end
  end
end
