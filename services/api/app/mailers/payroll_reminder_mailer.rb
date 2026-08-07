class PayrollReminderMailer < ApplicationMailer
  def payroll_reminder(company, payroll_data)
    @company = company
    @payroll_data = payroll_data
    @company_name = @payroll_data[:company_name] || company.name
    @payday = Date.parse(payroll_data[:payday])
    @days_remaining = (@payday - Date.current).to_i

    admin_emails = company.user_profiles
                          .joins(:company_members)
                          .joins('JOIN access_roles ON company_members.access_role_id = access_roles.id')
                          .where(access_roles: { role_type: 'admin' })
                          .includes(:notification_preference)
                          .reject do |admin|
                            admin.notification_preference&.settings&.dig('reminders',
                                                                         'payroll_run') == false
    end
                          .map(&:email)

    mail(
      to: admin_emails,
      subject: 'Reminder: Run your payroll before payday!'
    )
  end
end
