class PayrollContractorSyncJob < ApplicationJob
  queue_as :default
  retry_on StandardError, wait: 5.seconds, attempts: 3

  def perform(payroll_run_id, contractor_ids, contractor_type)
    payroll_run = PayrollRun.find(payroll_run_id)
    service = CheckHqPayrollItemService.new

    case contractor_type
    when 'loanout'
      sync_loanouts(payroll_run, contractor_ids, service)
    when 'third_party'
      sync_third_parties(payroll_run, contractor_ids, service)
    end
  rescue StandardError => e
    Rails.logger.error "PayrollContractorSyncJob failed: #{e.message}"
    raise
  end

  private

  def sync_loanouts(payroll_run, employee_ids, service)
    employees = payroll_run.payroll_employees.where(id: employee_ids).includes(:payee)
    contractor_payments = []

    employees.each do |employee|
      next unless employee.payee.loanout?
      next if employee.payee.ext_api_id.blank?

      workplace_ext_id = employee.payee.payable.company.company_work_locations.first&.ext_api_id
      next if workplace_ext_id.blank?

      line_item = employee.payroll_line_item
      next unless line_item

      contractor_payments << {
        employee: employee,
        line_item: line_item,
        workplace_ext_id: workplace_ext_id
      }
    end

    create_contractor_payments(contractor_payments, payroll_run, service) if contractor_payments.any?
  end

  def sync_third_parties(payroll_run, third_party_ids, service)
    third_parties = payroll_run.payroll_third_parties
                               .where(id: third_party_ids)
                               .where.not(third_party_type: 'child_trust')
                               .includes(:payee)

    contractor_payments = third_parties.filter_map do |third_party|
      next if third_party.payee.ext_api_id.blank?
      next if third_party.amount.to_f <= 0

      line_item = third_party.payroll_line_items.first
      next unless line_item

      {
        third_party: third_party,
        line_item: line_item,
        payroll_ext_id: payroll_run.ext_api_id
      }
    end

    return if contractor_payments.empty?

    payloads = contractor_payments.map do |payment|
      {
        payroll: payment[:payroll_ext_id],
        contractor: payment[:third_party].payee.ext_api_id,
        payment_method: 'manual',
        amount: payment[:third_party].amount.to_s
      }
    end

    response = service.batch_create_contractor_payments(payloads)
    return unless response.is_a?(Array)

    response.each_with_index do |payment_response, index|
      next unless payment_response.is_a?(Hash) && payment_response['id']

      contractor_payments[index][:line_item].update_column(:ext_api_id, payment_response['id'])
    end
  end

  def create_contractor_payments(payments, payroll_run, service)
    payloads = payments.map do |payment|
      {
        payroll: payroll_run.ext_api_id,
        contractor: payment[:employee].payee.ext_api_id,
        payment_method: 'manual',
        amount: payment[:employee].net_pay.to_s
      }
    end

    response = service.batch_create_contractor_payments(payloads)
    return unless response.is_a?(Array)

    response.each_with_index do |payment_response, index|
      next unless payment_response.is_a?(Hash) && payment_response['id']

      payments[index][:line_item].update_column(:ext_api_id, payment_response['id'])
    end
  end
end
