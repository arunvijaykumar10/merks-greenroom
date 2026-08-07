class PayrollEmployeeSyncJob < ApplicationJob
  queue_as :default
  retry_on StandardError, wait: 5.seconds, attempts: 3

  def perform(payroll_run_id, employee_ids)
    payroll_run = PayrollRun.find(payroll_run_id)
    employees = payroll_run.payroll_employees.where(id: employee_ids).includes(:payee)
    service = CheckHqPayrollItemService.new

    cleanup_zero_taxable_items(employees, service)
    sync_employees_with_checkhq(payroll_run, employees, service)
    wait_for_checkhq_processing
    update_taxes_from_checkhq(payroll_run, employees)
  rescue StandardError => e
    Rails.logger.error "PayrollEmployeeSyncJob failed: #{e.message}"
    raise
  end

  private

  def cleanup_zero_taxable_items(employees, service)
    employees.each do |employee|
      line_item = employee.payroll_line_item
      next if line_item&.ext_api_id.blank?

      employee.recalculate! if employee.taxable_income.nil?
      employee.reload
      next unless employee.taxable_income.zero?

      service.delete_payroll_item(line_item.ext_api_id)
      line_item.update_column(:ext_api_id, nil)
      employee.update_column(:external_api_tax_breakdown, [])
    rescue StandardError => e
      Rails.logger.warn "Failed to delete CheckHQ item: #{e.message}"
    end
  end

  def sync_employees_with_checkhq(payroll_run, employees, service)
    items_to_create = []
    items_to_update = []

    employees.each do |employee|
      next if employee.payee.ext_api_id.blank? || employee.taxable_income.zero? || employee.payee.loanout?

      workplace_ext_id = employee.payee.payable.company.company_work_locations.first&.ext_api_id
      next if workplace_ext_id.blank?

      line_item = employee.payroll_line_item
      next unless line_item

      item_payload = build_payroll_item_payload(
        payroll_run.ext_api_id,
        employee.payee.ext_api_id,
        workplace_ext_id,
        employee.taxable_income,
        employee.hours || 40
      )

      if line_item.ext_api_id.present?
        items_to_update << { id: line_item.ext_api_id, payload: item_payload, line_item: line_item }
      else
        items_to_create << { payload: item_payload, line_item: line_item }
      end
    end

    batch_create_items(items_to_create, service) if items_to_create.any?
    batch_update_items(items_to_update, service) if items_to_update.any?
  end

  def build_payroll_item_payload(payroll_ext_id, employee_ext_id, workplace_ext_id, amount, hours)
    {
      payroll: payroll_ext_id,
      employee: employee_ext_id,
      payment_method: 'manual',
      supplemental_tax_calc_method: 'flat',
      earnings: [{
        type: 'hourly',
        workplace: workplace_ext_id,
        amount: amount.to_s,
        hours: hours.to_f
      }]
    }
  end

  def batch_create_items(items, service)
    payloads = items.pluck(:payload)
    response = service.batch_create_payroll_items(payloads)

    # Handle single error response (item already exists)
    if response.is_a?(Hash) && response['error']&.dig('type') == 'payroll_item_already_exists'
      # Item exists in CheckHQ but we lost the ext_api_id - recover it from preview
      recover_missing_ext_api_ids(items, service)
      return
    end

    return unless response.is_a?(Array)

    response.each_with_index do |item_response, index|
      next unless item_response.is_a?(Hash) && item_response['id']

      items[index][:line_item].update_column(:ext_api_id, item_response['id'])
    end
  end

  def recover_missing_ext_api_ids(items, service)
    return if items.empty?

    # Get payroll_id from first item's payload
    payroll_ext_id = items.first[:payload][:payroll]
    preview = CheckHqPayrollService.new.preview_payroll(payroll_ext_id)
    return unless preview&.dig('items')

    items.each do |item|
      employee_ext_id = item[:payload][:employee]
      existing_item = preview['items'].find { |i| i['employee'] == employee_ext_id }
      next unless existing_item&.dig('id')

      # Update our line_item with the recovered ext_api_id
      item[:line_item].update_column(:ext_api_id, existing_item['id'])

      # Now update the item in CheckHQ with the new amount
      service.update_payroll_item(existing_item['id'], item[:payload])
    end
  end

  def batch_update_items(items, service)
    items.each { |item| service.update_payroll_item(item[:id], item[:payload]) }
  end

  def wait_for_checkhq_processing
    sleep 2
  end

  def update_taxes_from_checkhq(payroll_run, employees)
    preview = CheckHqPayrollService.new.preview_payroll(payroll_run.ext_api_id)
    return unless preview&.dig('items')

    preview['items'].each do |item|
      next unless item['employee']

      employee = employees.find { |e| e.payee.ext_api_id == item['employee'] }
      next unless employee

      taxes = item['taxes'].is_a?(Array) ? item['taxes'] : []
      employee.update_column(:external_api_tax_breakdown, taxes)
      employee.recalculate!
      employee.reload
    end
  end
end
