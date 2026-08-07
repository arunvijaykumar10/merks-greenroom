class PayrollFailureNotifierJob < ApplicationJob
  queue_as :default

  def perform(payroll_run_id, error_message)
    payroll_run = PayrollRun.find(payroll_run_id)
    company = payroll_run.company

    # Notify admins
    company.company_members.joins(:access_role)
           .where(access_roles: { role_type: %w[admin super_admin] })
           .find_each do |member|
             # Send notification (implement based on your notification system)
             Notification.create!(
               user_profile: member.profile,
               notification_type: 'payroll_processing_failed',
               message: "Payroll Processing Failed: Payroll run #{payroll_run.id} failed after multiple retries: #{error_message}"
             )
    end

    Rails.logger.error "Payroll processing permanently failed for PayrollRun #{payroll_run_id}"
  end
end
