# frozen_string_literal: true

module Atpam
  class BroadwayParser < BaseParser
    def retirement_401k_rate(part: nil)
      entry = deductions_section['401K']
      value = entry_value(entry)
      return nil if value.blank?

      # ATPAM Broadway 401K is employee deferral only - no employer match
      return nil if part == 'employer'

      rate = parse_percentage(value)
      return nil unless rate

      { rate: rate, type: :percentage, basis: 'base_rate' }
    end
  end
end
