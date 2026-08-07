require 'rails_helper'

RSpec.describe PayrollPerformance, type: :concern do
  let(:dummy_class) { Class.new { include PayrollPerformance } }
  let(:dummy_instance) { dummy_class.new }
  let(:payroll_run) do
    run = build(:payroll_run)
    run.save(validate: false)
    run
  end

  describe '#optimized_payroll_employees_query' do
    it 'returns payroll employees with optimized includes' do
      expect(payroll_run.payroll_employees).to receive(:includes).with(
        :payroll_line_items,
        :payroll_increments,
        :payroll_deductions,
        :payroll_allowances,
        :payroll_reimbursements,
        :payroll_salary_adjustments,
        payee: {
          internal_payee_engagement: [
            :payee_pay_rates,
            :payee_adjustments,
            { payee_union_config: :union }
          ]
        }
      ).and_return(payroll_run.payroll_employees)

      result = dummy_instance.send(:optimized_payroll_employees_query, payroll_run)
      expect(result).to eq(payroll_run.payroll_employees)
    end
  end

  describe '#batch_process_payroll_employees' do
    let(:payroll_employees) { double('payroll_employees') }

    it 'processes payroll employees in batches' do
      batch = [double('employee1'), double('employee2')]
      expect(payroll_employees).to receive(:find_in_batches).with(batch_size: 50).and_yield(batch)

      yielded_batch = nil
      dummy_instance.send(:batch_process_payroll_employees, payroll_employees) do |b|
        yielded_batch = b
      end

      expect(yielded_batch).to eq(batch)
    end

    it 'uses custom batch size when provided' do
      expect(payroll_employees).to receive(:find_in_batches).with(batch_size: 25)

      dummy_instance.send(:batch_process_payroll_employees, payroll_employees, batch_size: 25) { |batch| }
    end
  end

  describe '#cached_salary_adjustment_categories' do
    it 'returns salary adjustment categories with selected fields' do
      relation = double('relation')
      expect(SalaryAdjustmentCategory).to receive(:select).with(:id, :name, :category_type).and_return(relation)
      expect(relation).to receive(:to_a).and_return([])

      result = dummy_instance.send(:cached_salary_adjustment_categories)
      expect(result).to eq([])
    end
  end

  describe '#sanitize_for_log' do
    it 'sanitizes input for logging' do
      input = "<script>alert('xss')</script>\nLine 2\rLine 3"
      result = dummy_instance.send(:sanitize_for_log, input)
      expect(result).to eq('&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt; Line 2 Line 3')
    end

    it 'handles nil input' do
      result = dummy_instance.send(:sanitize_for_log, nil)
      expect(result).to eq('')
    end

    it 'strips whitespace' do
      result = dummy_instance.send(:sanitize_for_log, '  test  ')
      expect(result).to eq('test')
    end
  end
end
