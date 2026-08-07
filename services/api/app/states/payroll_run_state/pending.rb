# frozen_string_literal: true

module PayrollRunState
  class Pending < Base
    def start_processing!
      validate_can_process!
      transition_to(Processing)
      payroll_run.notify_observers(:processing_started) if payroll_run.respond_to?(:notify_observers)
    end

    def cancel! = transition_to(Cancelled)
    def pending? = true
    def submitted? = true
    def can_approve? = true
    def can_cancel? = true

    private

    def validate_can_process!
      errors = []
      errors << 'Payroll summary not generated' unless payroll_run.payroll_summary
      raise ArgumentError, "Cannot process payroll: #{errors.join(', ')}" if errors.any?
    end
  end
end
