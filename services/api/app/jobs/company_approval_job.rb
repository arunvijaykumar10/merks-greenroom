class CompanyApprovalJob < ApplicationJob
  queue_as :default

  def perform(company_id)
    company = Company.find(company_id)

    ActiveRecord::Base.transaction do
      # Approve company
      company.update!(approved: true)

      # Approve related records if they exist
      company.bank_config&.update!(approved: true)
      company.payroll_config&.update!(approved: true)
      company.company_union_configuration&.update!(approved: true)

      company.update!(onboarded: true) if company.timeline_onboarded? && !company.onboarded?
    end

    # Send approval notification email
    Mailer.company_approved(company).deliver_now
  end
end
