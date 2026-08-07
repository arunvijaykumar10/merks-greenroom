require 'rails_helper'

RSpec.describe PayrollLineItemFormatter, type: :concern do
  let(:dummy_class) { Class.new { include PayrollLineItemFormatter } }
  let(:subject) { dummy_class.new }

  let(:payee) do
    double('payee', id: 1, full_name: 'John Doe', payee_type: 'employee', payable_type: 'CompanyMember', payable: nil)
  end
  let(:engagement) { double('engagement') }
  let(:payrollable) { double('payrollable', base_rate: 1000.0) }
  let(:line_item) do
    double('line_item', id: 1, payee: payee, payrollable: payrollable, payrollable_id: 1, net_pay: 900.0)
  end

  before do
    allow(payee).to receive(:internal_payee_engagement).and_return(engagement)
    allow(engagement).to receive_message_chain(:payee_union_config, :union, :name).and_return('Test Union')
    allow(engagement).to receive_message_chain(:payee_union_config, :union, :code).and_return('AEA')
    allow(engagement).to receive_message_chain(:payee_adjustments, :where).and_return([])
    allow(line_item).to receive_messages(payroll_salary_adjustments: [], payroll_increments: [],
                                         payroll_deductions: [], payroll_allowances: [], payroll_reimbursements: [], employer_fringes: [])
  end

  describe '#format_detailed_line_item' do
    it 'formats line item with basic pay rate' do
      result = subject.format_detailed_line_item(line_item)

      expect(result[:line_item_id]).to eq(line_item.id)
      expect(result[:payee_id]).to eq(payee.id)
      expect(result[:full_name]).to eq(payee.full_name)
      expect(result[:pay_rate]).to eq(1000.0)
      expect(result[:total_gross_wages]).to eq(1000.0)
    end

    it 'includes salary adjustments in calculation' do
      salary_adjustment = double('salary_adjustment',
                                 id: 1,
                                 rate: 200.0,
                                 units: 1.0,
                                 calculated_amount: 200.0,
                                 amount: 200.0,
                                 cost_code: nil,
                                 class_code: nil,
                                 prorate_data: nil,
                                 salary_adjustment_category: double(name: 'Bonus'))
      allow(line_item).to receive(:payroll_salary_adjustments).and_return([salary_adjustment])

      result = subject.format_detailed_line_item(line_item)

      expect(result[:salary_adjustments][:total]).to eq(200.0)
      expect(result[:total_gross_wages]).to eq(1200.0)
    end

    it 'includes increments from payee and payroll' do
      payee_adjustments = [double('payee_adjustment', id: 1, category: 'Merit', amount: 100.0)]
      payroll_increment = double('payroll_increment',
                                 id: 1,
                                 increment_type: 'Overtime',
                                 description: 'Overtime pay',
                                 rate: 50.0,
                                 units: 1.0,
                                 calculated_amount: 50.0,
                                 amount: 50.0,
                                 cost_code: nil,
                                 class_code: nil)

      allow(engagement).to receive_message_chain(:payee_adjustments,
                                                 :where).with(adjustment_type: 'increment').and_return(payee_adjustments)
      allow(line_item).to receive(:payroll_increments).and_return([payroll_increment])

      result = subject.format_detailed_line_item(line_item)

      expect(result[:increments][:total]).to eq(50.0)
      expect(result[:total_gross_wages]).to eq(1050.0)
    end

    it 'includes deductions from payee and payroll' do
      payee_deductions = [double('payee_deduction', id: 1, category: 'Tax', amount: 50.0, frequency: 'monthly')]
      payroll_deduction = double('payroll_deduction',
                                 id: 1,
                                 deduction_type: 'Insurance',
                                 deduction_category: 'insurance',
                                 rate: 0.1,
                                 units: 1.0,
                                 amount: 100.0,
                                 class_code: nil,
                                 is_catch_up: false,
                                 source: 'default')

      allow(engagement).to receive_message_chain(:payee_adjustments,
                                                 :where).with(adjustment_type: 'deduction').and_return(payee_deductions)
      allow(line_item).to receive(:payroll_deductions).and_return([payroll_deduction])
      allow(payroll_deduction).to receive(:calculated_amount).with(1000.0).and_return(100.0)

      result = subject.format_detailed_line_item(line_item)

      expect(result[:deductions][:total]).to eq(100.0)
    end

    it 'includes allowances and reimbursements' do
      allowance = double('allowance',
                         id: 1,
                         allowance_type: 'Travel',
                         description: 'Travel allowance',
                         rate: 75.0,
                         amount: 75.0,
                         cost_code: nil,
                         class_code: nil)
      reimbursement = double('reimbursement',
                             id: 1,
                             reimbursement_type: 'Meals',
                             description: 'Meal reimbursement',
                             rate: 25.0,
                             amount: 25.0,
                             cost_code: nil,
                             class_code: nil,
                             document: double(attached?: false))

      allow(line_item).to receive_messages(payroll_allowances: [allowance], payroll_reimbursements: [reimbursement])

      result = subject.format_detailed_line_item(line_item)

      expect(result[:allowances][:total]).to eq(75.0)
      expect(result[:reimbursements][:total]).to eq(25.0)
      expect(result[:total_reimbursements_allowances]).to eq(100.0)
    end

    it 'handles nil engagement gracefully' do
      allow(payee).to receive(:internal_payee_engagement).and_return(nil)

      result = subject.format_detailed_line_item(line_item)

      expect(result[:union_type]).to be_nil
      expect(result[:increments][:breakdown]).to eq([])
      expect(result[:deductions][:breakdown]).to eq([])
    end
  end
end
