# frozen_string_literal: true

module PayrollRunState
  class Processing < Base
    def mark_as_paid!
      transition_to(Paid)
      payroll_run.notify_observers(:marked_as_paid) if payroll_run.respond_to?(:notify_observers)
    end

    def mark_as_partially_paid!
      transition_to(PartiallyPaid)
      payroll_run.notify_observers(:marked_as_partially_paid) if payroll_run.respond_to?(:notify_observers)
    end

    def processing? = true
  end
end
