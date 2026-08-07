# frozen_string_literal: true

module PayrollRunState
  class Paid < Base
    def paid? = true
    def can_be_adjusted? = payroll_run.payroll_config&.same_week?
  end
end
