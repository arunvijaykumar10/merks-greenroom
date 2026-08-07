class Mailer < ApplicationMailer
  def welcome_email(user, company = nil, base_url: nil)
    @user = user
    @company = company || user.companies.first
    @email_title = 'Welcome to Greenroom - Your Payroll Solution'
    @header_title = 'Welcome to Greenroom'
    @login_url = base_url

    mail(
      to: @user.email,
      subject: 'Welcome to Greenroom - Your Payroll Solution'
    )
  end

  def password_reset_success_email(user, base_url: nil)
    @user = user
    @email_title = 'Password Reset Successful - Greenroom'
    @header_title = 'Password Reset Successful'
    @login_url = base_url

    mail(
      to: @user.email,
      subject: 'Password Reset Successful - Greenroom'
    )
  end

  def invite_admin_email(user, company, inviter, base_url: nil)
    @user = user
    @company = company
    @inviter = inviter
    @email_title = "You've been invited to join #{company.name} - Greenroom"
    @header_title = 'Payroll Admin Invitation'
    @login_url = base_url

    mail(
      to: @user.email,
      subject: "You've been invited to join #{company.name} - Greenroom"
    )
  end

  def payroll_reminder(company, payroll_data)
    @company = company
    @payroll_data = payroll_data
    @company_name = @payroll_data[:company_name] || company.name
    @payday = Date.parse(payroll_data[:payday])
    @days_remaining = (@payday - Date.current).to_i
    @period_start = payroll_data[:period_start] ? Date.parse(payroll_data[:period_start]) : nil
    @period_end = payroll_data[:period_end] ? Date.parse(payroll_data[:period_end]) : nil
    @frequency = payroll_data[:frequency]
    @email_title = 'Payroll Action Required – Upcoming Payday Reminder'
    @header_title = 'Payroll Reminder'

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
      subject: 'Payroll Action Required – Upcoming Payday Reminder'
    )
  end

  def payees_onboarding_reminder(company, admins, payee = nil)
    @company = company
    @company_name = company.name
    @header_title = 'Payee Onboarded'
    @payee_name = payee&.full_name
    @onboarded_payees_count = company.payees.where(onboarded: true).count

    admin_emails = admins.map(&:email)

    mail(
      to: admin_emails,
      subject: "#{@payee_name} onboarded for #{@company_name}"
    )
  end

  def company_approved(company)
    @company = company
    @company_name = company.name
    @email_title = "Company #{@company_name} has been approved"
    @header_title = 'Company Approved'

    mail(
      to: company.owned_by.email,
      subject: "Company #{@company_name} has been approved"
    )
  end

  def pre_pay_reminder(payee)
    @payee = payee
    @pay_by_date = Date.new(Date.current.year, 12, 5)

    parser = PayrollSummaryParser.new(payee.payable.company)
    @paid_months = parser.calculate_paid_months(payee)
    @year_summary = parser.calculate_year_summary(payee)

    @email_title = 'Prepay Notification - Pay by December 5th!'
    @header_title = 'Prepay Notification'

    mail(
      to: @payee.email,
      subject: 'Prepay Notification - The due date is December 5th!'
    )
  end
end
