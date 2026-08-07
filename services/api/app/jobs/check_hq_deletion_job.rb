class CheckHqDeletionJob < ApplicationJob
  queue_as :default

  def perform(deletion_data)
    service = CheckHqPayrollItemService.new

    # Delete employee/loanout from CheckHQ
    if deletion_data[:employee_ext_id].present?
      delete_employee_or_loanout(service, deletion_data)
    end

    # Delete third parties from CheckHQ
    deletion_data[:third_party_ext_ids].each do |ext_id|
      delete_third_party(service, ext_id)
    end
  end

  private

  def delete_employee_or_loanout(service, data)
    if data[:employee_type] == 'loanout'
      service.delete_contractor_payment(data[:employee_ext_id])
      Rails.logger.info "Deleted CheckHQ contractor payment: #{data[:employee_ext_id]}"
    else
      service.delete_payroll_item(data[:employee_ext_id])
      Rails.logger.info "Deleted CheckHQ payroll item: #{data[:employee_ext_id]}"
    end
  rescue StandardError => e
    Rails.logger.error "Failed to delete employee from CheckHQ: #{e.message}"
  end

  def delete_third_party(service, ext_id)
    service.delete_contractor_payment(ext_id)
    Rails.logger.info "Deleted CheckHQ contractor payment: #{ext_id}"
  rescue StandardError => e
    Rails.logger.error "Failed to delete third party from CheckHQ: #{e.message}"
  end
end
