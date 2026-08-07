# frozen_string_literal: true

module PayrollRunState
  class Draft < Base
    def submit_for_approval!
      validate_can_submit!
      transition_to(Pending)
      payroll_run.notify_observers(:submitted_for_approval) if payroll_run.respond_to?(:notify_observers)
    end

    def cancel! = transition_to(Cancelled)
    def draft? = true
    def can_edit? = true
    def can_cancel? = true
    def editable_fields = %i[period_start period_end payday frequency payroll_type]

    private

    def validate_can_submit!
      errors = []
      errors << 'No employees in payroll' if payroll_run.payroll_employees.empty?
      errors << 'Missing payday' unless payroll_run.payday
      errors << 'Missing period dates' unless payroll_run.period_start && payroll_run.period_end
      raise ArgumentError, "Cannot submit payroll: #{errors.join(', ')}" if errors.any?
    end
  end
end
