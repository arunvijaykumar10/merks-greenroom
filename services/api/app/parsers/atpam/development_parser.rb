# frozen_string_literal: true

module Atpam
  class DevelopmentParser < BaseParser
    def retirement_401k_rate(part: nil)
      nil # ATPAM Development has no 401K
    end

    def deduction_categories
      ["#{UNION_CODE}-Dues"]
    end
  end
end
