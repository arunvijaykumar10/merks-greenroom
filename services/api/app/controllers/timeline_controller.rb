class TimelineController < ApplicationController
  before_action :set_company_context

  def payroll_setup
    authorize :timeline, :show?

    @steps = [
      {
        title: 'Re-review Onboarding progress',
        status: onboarding_status,
        completed_at: @company.created_at
      },
      {
        title: 'Review and finalize payroll',
        status: payroll_review_status,
        due_date: calculate_due_date(3),
        action_label: payroll_review_status == 'pending' ? 'Start' : 'Continue'
      },
      {
        title: 'Submit payroll',
        status: payroll_submit_status,
        due_date: calculate_due_date(5),
        action_label: 'Submit'
      },
      {
        title: 'Payments arrive',
        status: payment_status,
        due_date: calculate_due_date(12)
      }
    ]

    render :payroll_setup
  end

  private

  def onboarding_status
    @company.all_tables_complete? ? 'completed' : 'in-progress'
  end

  def payroll_review_status
    return 'pending' unless @company.all_tables_complete?
    return 'completed' if @company.company_review&.status == 'approved'

    'in-progress'
  end

  def payroll_submit_status
    return 'pending' unless payroll_review_status == 'completed'

    'pending' # This would be updated based on actual payroll submission logic
  end

  def payment_status
    return 'pending' unless payroll_submit_status == 'completed'

    'pending' # This would be updated based on actual payment processing
  end

  def calculate_due_date(days_from_now)
    days_from_now.days.from_now.strftime('%b %d')
  end
end
