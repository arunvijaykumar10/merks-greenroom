class PayrollSummariesController < ApplicationController
  include SecureParams
  include PayrollSummaryBuilder

  PAYROLL_LINE_ITEMS_ID = 'payroll_line_items.id'.freeze

  before_action :set_company
  before_action :set_payroll_run

  def show
    authorize @payroll_run, :show?

    summary = PayrollSummary.find_by(payroll_run: @payroll_run)
    summary ||= PayrollSummary.generate_for_payroll_run(@payroll_run)
    render json: summary.summary_data
  end

  def create
    authorize @payroll_run, :show?

    summary = PayrollSummary.generate_for_payroll_run(@payroll_run)
    render json: summary.summary_data, status: :created
  end

  private

  def set_payroll_run
    payroll_run_id = validate_and_convert_id(:payroll_run_id)
    return unless payroll_run_id

    @payroll_run = @company.payroll_runs.find(payroll_run_id)
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  def group_by_department(line_items)
    line_items.group_by do |item|
      classify_department(item)
    end
  end

  def classify_department(item)
    data = item.line_item_data
    payee_type = data['payee_type']
    third_party_type = data['third_party_type'] || data['one_time_payee_type']

    # Check third_party_type first to ensure agents, managers, child_trusts are grouped as vendors
    case third_party_type
    when 'agent', 'manager', 'child_trust', 'one_time_bill'
      'Vendors'
    else
      case payee_type
      when 'employee', 'loanout'
        department = data['department'] || 'Non-Union'
        map_union_code(department)
      when 'contractor'
        'Contractors'
      when 'vendor'
        'Vendors'
      else
        'Other'
      end
    end
  end

  def map_union_code(department)
    union = Union.find_by(name: department)
    union ? union.code : department
  end

  def sort_departments(department_groups)
    # Define fixed order: Union departments first (alphabetically), then Contractors, then Vendors
    department_groups.sort_by do |dept, _items|
      case dept
      when 'Contractors'
        [1, dept]
      when 'Vendors'
        [2, dept]
      else
        [0, dept] # Union departments and others come first, sorted alphabetically
      end
    end
  end

  def build_department_summary(department, items)
    is_non_employee = %w[Vendors Contractors].include?(department)
    grouped_data =
      if is_non_employee
        { department => items } # Group all items under the department name
      else
        items.group_by { |item| item.line_item_data['job_title'].presence || 'No Job Title' }
      end

    summary = {
      category: department,
      payees_count: items.count,
      deductions: build_deductions_summary(items),
      additions: build_additions_summary(items),
      taxes: build_taxes_summary(items),
      net_pay: items.sum { |item| item.line_item_data['net_pay'].to_f },
      employer_fringe: build_employer_fringe_summary(items),
      payroll_line_items: grouped_data.transform_values do |job_items|
        job_items.map do |item|
          item.line_item_data.merge('paid' => item.paid)
        end
      end
    }

    if is_non_employee
      summary[:fee] = {
        total: items.sum { |item| item.line_item_data['net_pay'].to_f },
        breakdowns: [{ category: 'Fee', amount: items.sum { |item| item.line_item_data['net_pay'].to_f } }]
      }
    else
      summary[:wages] = build_wages_summary(items)
    end

    summary
  end

  def build_payee_type_summary(line_items)
    payee_groups = group_by_payee_type(line_items)

    {
      employees: build_employee_summary(payee_groups[:employees] || []),
      vendors: build_vendor_summary(payee_groups[:vendors] || []),
      contractors: build_contractor_summary(payee_groups[:contractors] || [])
    }
  end

  def group_by_payee_type(line_items)
    line_items.group_by do |item|
      data = item.line_item_data
      payee_type = data['payee_type']
      third_party_type = data['third_party_type']

      # Check third_party_type first to ensure agents, managers, child_trusts are grouped as vendors
      if third_party_type.in?(%w[agent manager child_trust])
        :vendors
      else
        case payee_type
        when 'employee', 'loanout'
          :employees
        when 'contractor'
          :contractors
        else
          :vendors
        end
      end
    end
  end
end
