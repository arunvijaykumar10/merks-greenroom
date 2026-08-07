class PayrollSummary < ApplicationRecord
  belongs_to :payroll_run

  validates :payroll_run_id, uniqueness: true

  # Delegate associations to payroll_run for decorator access
  delegate :payroll_employees, :payroll_third_parties, :payroll_line_items, to: :payroll_run

  PAYROLL_LINE_ITEM_ID = 'payroll_line_items.id'.freeze

  def self.generate_for_payroll_run(payroll_run)
    summary = find_or_initialize_by(payroll_run: payroll_run)
    summary.generate_summary_data
    summary.save!
    summary
  end

  def generate_summary_data
    controller = PayrollSummariesController.new
    controller.instance_variable_set(:@payroll_run, payroll_run)

    line_items = PayrollLineItem.where(
      id: [
        payroll_run.payroll_employees.joins(:payroll_line_item).pluck(PAYROLL_LINE_ITEM_ID),
        payroll_run.payroll_third_parties.joins(:payroll_line_item).pluck(PAYROLL_LINE_ITEM_ID),
        payroll_run.payroll_one_time_payees.joins(:payroll_line_items).pluck(PAYROLL_LINE_ITEM_ID)
      ].flatten
    ).where.not(line_item_data: {})

    department_groups = controller.send(:group_by_department, line_items)
    sorted_departments = controller.send(:sort_departments, department_groups)

    self.summary_data = {
      payroll_run: {
        id: payroll_run.id,
        period_start: payroll_run.period_start,
        period_end: payroll_run.period_end,
        frequency: payroll_run.frequency,
        status: payroll_run.status,
        payday: payroll_run.pay_date
      },
      summary: controller.send(:build_payee_type_summary, line_items),
      department_totals: sorted_departments.map do |dept, items|
        controller.send(:build_department_summary, dept, items)
      end
    }
  end
end
