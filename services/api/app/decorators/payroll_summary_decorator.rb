# frozen_string_literal: true

class PayrollSummaryDecorator < SimpleDelegator
  def initialize(payroll_summary)
    super
    @payroll_summary = payroll_summary
  end

  attr_reader :payroll_summary
end
