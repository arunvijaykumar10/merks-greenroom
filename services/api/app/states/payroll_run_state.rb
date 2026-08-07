# frozen_string_literal: true

module PayrollRunState
  class Base
    attr_reader :payroll_run

    def initialize(payroll_run) = @payroll_run = payroll_run

    # Default implementations that raise errors
    def submit_for_approval! = invalid_transition!('submit for approval')
    def start_processing! = invalid_transition!('start processing')
    def mark_as_paid! = invalid_transition!('mark as paid')
    def mark_as_partially_paid! = invalid_transition!('mark as partially paid')
    def cancel! = invalid_transition!('cancel')

    # State queries
    def draft? = false
    def pending? = false
    def processing? = false
    def paid? = false
    def partially_paid? = false
    def cancelled? = false

    # State-specific behavior
    def can_edit? = false
    def can_approve? = false
    def can_cancel? = false
    def editable_fields = []
    def status_name = self.class.name.demodulize.underscore.chomp('_state')

    protected

    def transition_to(new_state_class)
      old_status = payroll_run.status
      new_status = new_state_class.name.demodulize.underscore.chomp('_state')
      payroll_run.update!(status: new_status)
      payroll_run.notify_observers(:status_changed, old_status, new_status) if payroll_run.respond_to?(:notify_observers)
    end

    def invalid_transition!(action) = raise ArgumentError, "Cannot #{action} from #{status_name} status"
  end

  def self.for(status, payroll_run)
    case status
    in 'draft' then Draft.new(payroll_run)
    in 'pending' then Pending.new(payroll_run)
    in 'processing' then Processing.new(payroll_run)
    in 'paid' then Paid.new(payroll_run)
    in 'partially_paid' then PartiallyPaid.new(payroll_run)
    in 'cancelled' then Cancelled.new(payroll_run)
    else raise ArgumentError, "Unknown payroll run status: #{status}"
    end
  end
end
