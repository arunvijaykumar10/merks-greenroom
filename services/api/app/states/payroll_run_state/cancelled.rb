# frozen_string_literal: true

module PayrollRunState
  class Cancelled < Base
    def cancelled? = true
  end
end
