require 'rails_helper'

RSpec.describe UnionSummaryReportService, type: :service do
  let(:payroll_run) do
    run = build(:payroll_run)
    run.save(validate: false)
    run
  end
  let(:union) { create(:union, name: 'AEA', code: 'AEA') }

  let(:payee) { create(:payee) }
  let(:internal_payee_engagement) do
    create(:internal_payee_engagement,
           payee: payee,
           benefits: { 'opt_in_401k_percentage' => 3.0 })
  end

  let(:line_item_data) do
    {
      'id' => 1,
      'payee_id' => payee.id,
      'payee_type' => 'employee',
      'department' => 'AEA',
      'job_title' => 'Principal Actor',
      'full_name' => 'John Doe',
      'ssn' => '123-45-6789',
      'wages' => {
        'total' => 1000.0,
        'salary' => { 'salary_rehearsal' => 1000.0 },
        'salary_adjustments' => { 'total' => 20.0 },
        'increments' => { 'total' => 0.0 }
      },
      'gross_salary' => 1000.0,
      'net_pay' => 885.0,
      'additions' => { 'total' => 0.0 },
      'taxes' => { 'total' => 0.0 },
      'deductions' => {
        'breakdowns' => [
          { 'category' => 'AEA-Dues', 'amount' => 25.0 },
          { 'category' => 'AEA-401K', 'amount' => 30.0 }
        ]
      },
      'employer_fringe' => {
        'breakdowns' => [
          { 'category' => 'AEA-Health', 'amount' => 50.0 },
          { 'category' => 'AEA-Pension', 'amount' => 60.0 },
          { 'category' => 'AEA-401K', 'amount' => 10.0 }
        ]
      }
    }
  end
  let(:payroll_line_item) do
    payroll_employee = build(:payroll_employee, payroll_run: payroll_run)
    payroll_employee.save(validate: false)
    item = build(:payroll_line_item, payrollable: payroll_employee, line_item_data: line_item_data)
    item.save(validate: false)
    item
  end

  let(:report_columns) do
    [
      { key: :dues, label: 'Dues 2.5%', source: :deduction, category: 'AEA-Dues' },
      { key: :health, label: 'Health $175', source: :employer_fringe, category: 'AEA-Health' },
      { key: :pension, label: 'Pension 6%', source: :employer_fringe, category: 'AEA-Pension' },
      { key: :employer_401k, label: 'Employer 401K 1%', source: :employer_fringe, category: 'AEA-401K' },
      { key: :employee_401k, label: 'Employee 401K 3%', source: :deduction, category: 'AEA-401K' },
      { key: :deferral_rate, label: 'Deferral Rate', source: :meta }
    ]
  end

  before do
    allow(Union).to receive(:find_by).with(code: 'AEA').and_return(union)
    allow(Union).to receive(:find_by).with(name: 'AEA').and_return(union)
    internal_payee_engagement
  end

  describe '#call' do
    subject(:result) { service.call }

    let(:service) { described_class.new(payroll_run: payroll_run) }

    before do
      allow(service).to receive_messages(line_items: [payroll_line_item], classify_department: 'AEA')
      allow(service).to receive(:report_columns_for).with(union).and_return([nil, report_columns])
    end

    it 'returns payroll run summary' do
      expect(result[:data][:payroll_run][:id]).to eq(payroll_run.id)
      expect(result[:data][:payroll_run][:frequency]).to eq(payroll_run.frequency)
      expect(result[:data][:union_summary].size).to eq(1)
      expect(result[:data][:union_summary].first[:union][:status]).to eq('draft')
    end

    it 'returns columns array with key and label' do
      columns = result[:data][:union_summary].first[:union][:columns]
      expect(columns).to eq([
                              { key: 'dues', label: 'Dues 2.5%' },
                              { key: 'health', label: 'Health $175' },
                              { key: 'pension', label: 'Pension 6%' },
                              { key: 'employer_401k', label: 'Employer 401K 1%' },
                              { key: 'employee_401k', label: 'Employee 401K 3%' },
                              { key: 'deferral_rate', label: 'Deferral Rate' }
                            ])
    end

    it 'calculates union totals correctly' do
      totals = result[:data][:union_summary].first[:union][:totals]
      expect(totals[:employees_count]).to eq(1)
      expect(totals[:wages_total]).to eq(1000.0)
      expect(totals[:adjustments]).to eq(20.0)
      expect(totals[:vacation_pay]).to eq(0.0)
      expect(totals[:dues]).to eq(25.0)
      expect(totals[:employer_401k]).to eq(10.0)
      expect(totals[:employee_401k]).to eq(30.0)
      expect(totals[:health]).to eq(50.0)
      expect(totals[:pension]).to eq(60.0)
      expect(totals[:net_pay_total]).to eq(885.0)
      expect(totals[:deferral_rate]).to be_nil
    end

    it 'builds employee details correctly' do
      employee = result[:data][:union_summary].first[:union][:job_titles].first[:employees].first
      expect(employee[:name]).to eq('John Doe')
      expect(employee[:ssn]).to eq('123-45-6789')
      expect(employee[:salary]).to eq(1000.0)
      expect(employee[:adjustments]).to eq(20.0)
      expect(employee[:vacation_pay]).to eq(0.0)
      expect(employee[:gross_salary]).to eq(1000.0)
      breakdown = employee[:breakdown]
      expect(breakdown[:dues]).to eq(25.0)
      expect(breakdown[:employer_401k]).to eq(10.0)
      expect(breakdown[:employee_401k]).to eq(30.0)
      expect(breakdown[:health]).to eq(50.0)
      expect(breakdown[:pension]).to eq(60.0)
      expect(breakdown[:deferral_rate]).to eq(3.0)
    end
  end
end
