class DeleteDraftPayrollsJob < ApplicationJob
  queue_as :default

  def perform(company_ext_id)
    check_hq_service = CheckHqCompanyService.new
    draft_payrolls = check_hq_service.list_payrolls(company_ext_id, 'draft')

    return unless draft_payrolls[:success] && draft_payrolls[:data]['results']&.any?

    draft_payrolls[:data]['results'].each do |payroll|
      check_hq_service.delete_payroll(payroll['id'])
    end
  end
end
