class PayrollBatchProcessJob < ApplicationJob
  queue_as :default
  retry_on StandardError, wait: 5.seconds, attempts: 3

  discard_on ActiveJob::DeserializationError do |job, error|
    PayrollFailureNotifierJob.perform_later(job.arguments.first, error.message)
  end

  after_discard do |job, error|
    payroll_run_id = job.arguments.first
    payroll_run = PayrollRun.find_by(id: payroll_run_id)
    payroll_run&.update_column(:status, 'failed')
    PayrollFailureNotifierJob.perform_later(payroll_run_id, error.message)
  end

  def perform(payroll_run_id, options = {})
    payroll_run = PayrollRun.find(payroll_run_id)
    payroll_run.update_column(:status, 'processing')

    return unless should_sync_with_checkhq?(payroll_run)

    # Step 1: Parallel CheckHQ sync for employees and loanouts
    sync_parallel(payroll_run)

    # Step 2: Calculate child trusts (after employee taxes calculated)
    calculate_child_trusts(payroll_run)

    # Step 3: Create all third parties (agents, managers, child trusts)
    create_third_parties(payroll_run)

    # Step 4: Sync only agent/manager third parties to CheckHQ (exclude child trust)
    sync_third_parties_parallel(payroll_run)

    # Step 5: Populate line item data
    populate_line_items(payroll_run, options)

    # Keep status as draft until admin submits for approval
    payroll_run.update_column(:status, 'draft')
  rescue StandardError => e
    payroll_run&.update_column(:status, 'failed')
    Rails.logger.error "PayrollBatchProcessJob failed for PayrollRun #{payroll_run_id}: #{e.message}"
    Rails.logger.error e.backtrace.join("\n")
    raise
  end

  private

  def sync_parallel(payroll_run)
    employees = payroll_run.payroll_employees.includes(:payee)
    regular_employees = employees.reject { |e| e.payee.loanout? }
    loanout_employees = employees.select { |e| e.payee.loanout? }

    PayrollEmployeeSyncJob.perform_later(payroll_run.id, regular_employees.map(&:id)) if regular_employees.any?
    PayrollContractorSyncJob.perform_later(payroll_run.id, loanout_employees.map(&:id), 'loanout') if loanout_employees.any?

    # Wait for all jobs to complete
    wait_for_jobs_completion
    payroll_run.calculate_totals!
  rescue Faraday::ConnectionFailed, Socket::ResolutionError => e
    Rails.logger.error "CheckHQ connection failed: #{e.message}"
    raise StandardError, "CheckHQ unavailable: #{e.message}"
  end

  def should_sync_with_checkhq?(payroll_run)
    payroll_run.ext_api_id.present?
  end

  def wait_for_jobs_completion
    # Wait for background jobs to complete (simplified for now)
    sleep 5
  end

  def calculate_child_trusts(payroll_run)
    payroll_run.payroll_employees.each do |employee|
      next unless employee.payee.internal_payee_engagement&.payee_child_trust_config

      config = employee.payee.internal_payee_engagement.payee_child_trust_config
      base_net_pay = employee.total_gross_wages + employee.total_allowances +
                     employee.total_reimbursements - employee.total_pre_tax_deductions -
                     employee.total_taxes

      child_trust = (base_net_pay * config.trust_percentage / 100).round(2)
      employee.update_columns(
        net_pay: base_net_pay - child_trust
      )

      # Store child trust amount in instance variable for later use
      employee.instance_variable_set(:@child_trust_amount, child_trust)
    end
  end

  def create_third_parties(payroll_run)
    PayrollRun.transaction do
      payroll_run.payroll_employees.each do |employee|
        create_agent_manager_third_parties(employee)
        create_child_trust_third_party(employee)
      end

      # Recalculate agent/manager commission amounts after all associations are created
      recalculate_agent_manager_amounts(payroll_run)
    end
  end

  def recalculate_agent_manager_amounts(payroll_run)
    payroll_run.payroll_third_parties.where(third_party_type: %w[agent manager]).find_each do |third_party|
      AgentManagerCommissionService.new(third_party).recalculate_commission
    end
  end

  def create_agent_manager_third_parties(employee)
    engagement = employee.payee.internal_payee_engagement
    return unless engagement

    Representative.kept.where(
      representative_type: %w[agent manager],
      internal_payee_engagement: engagement
    ).find_each do |rep|
      third_party = employee.payroll_run.payroll_third_parties.find_or_create_by!(
        payee: rep.payee,
        third_party_type: rep.representative_type
      ) do |tp|
        tp.purpose = 'commission'
        tp.amount = 0
      end

      # Service handles earning_code → percentage logic
      percentage = AgentManagerCommissionService.percentage_for_earning_code(rep, employee.selected_pay_rate&.earning_code)

      # Find or create association, but update percentage if it changed
      association = PayrollEmployeeThirdPartyAssociation.find_or_initialize_by(
        payroll_employee: employee,
        payroll_third_party: third_party
      )
      association.association_type = "#{rep.representative_type}_commission"
      association.percentage = percentage
      association.save!
    end
  end

  def create_child_trust_third_party(employee)
    # Get child trust amount from instance variable
    child_trust_amount = employee.instance_variable_get(:@child_trust_amount)
    return unless child_trust_amount&.positive?

    third_party = employee.payroll_run.payroll_third_parties.find_or_create_by!(
      payee: employee.payee,
      third_party_type: 'child_trust'
    ) do |tp|
      tp.purpose = 'trust_distribution'
      tp.amount = child_trust_amount
    end

    # Create association (use find_or_initialize_by to handle percentage updates)
    association = PayrollEmployeeThirdPartyAssociation.find_or_initialize_by(
      payroll_employee: employee,
      payroll_third_party: third_party
    )
    association.association_type = 'child_trust'
    association.percentage = employee.payee.internal_payee_engagement&.payee_child_trust_config&.trust_percentage
    association.save!
  end

  def sync_third_parties_parallel(payroll_run)
    # Sync all third parties except child trust to CheckHQ (child trust is internal only)
    third_party_ids = payroll_run.payroll_third_parties
                                 .where(third_party_type: %w[agent manager contractor vendor])
                                 .ids
    return if third_party_ids.empty?

    PayrollContractorSyncJob.perform_later(payroll_run.id, third_party_ids, 'third_party')
  rescue StandardError => e
    Rails.logger.error "Third party CheckHQ sync failed: #{e.message}"
    raise
  end

  def populate_line_items(payroll_run, options = {})
    # Default to populating both employee and third party line items
    populate_employees = options.fetch(:payroll_employee, true)
    populate_third_parties = options.fetch(:payroll_third_party, true)

    # Populate employee line items
    if populate_employees
      employee_line_items = payroll_run.payroll_line_items
                                       .where(payrollable_type: 'PayrollEmployee')
                                       .includes(
                                         payrollable: {
                                           payee: {
                                             internal_payee_engagement: %i[
                                               payee_pay_rates
                                               payee_adjustments
                                               payee_union_config
                                               payee_child_trust_config
                                             ]
                                           },
                                           payroll_allowances: [],
                                           payroll_reimbursements: [],
                                           payroll_deductions: [],
                                           payroll_increments: [],
                                           tax_withholdings: [],
                                           employer_fringes: []
                                         }
                                       )

      employee_line_items.each(&:populate_line_item_data!)
    end

    # Populate third party line items
    return unless populate_third_parties

    third_party_line_items = payroll_run.payroll_line_items
                                        .where(payrollable_type: 'PayrollThirdParty')
                                        .includes(payrollable: { payee: [] })

    third_party_line_items.each(&:populate_line_item_data!)
  end
end
