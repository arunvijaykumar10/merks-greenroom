# frozen_string_literal: true

module PayrollRunState
  class PartiallyPaid < Base
    def mark_as_paid!
      transition_to(Paid)
      payroll_run.notify_observers(:marked_as_paid) if payroll_run.respond_to?(:notify_observers)
    end

    def partially_paid? = true
  end
end
