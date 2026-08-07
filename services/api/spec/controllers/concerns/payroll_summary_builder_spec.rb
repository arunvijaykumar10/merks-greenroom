require 'rails_helper'

RSpec.describe PayrollSummaryBuilder, type: :concern do
  SAG_DUES = 'SAG-Dues'.freeze
  SAG_HEALTH = 'SAG-Health'.freeze
  SCREEN_ACTORS_GUILD = 'Screen Actors Guild'.freeze

  let(:dummy_class) { Class.new { include PayrollSummaryBuilder } }
  let(:subject) { dummy_class.new }
  let(:mock_item) { double('PayrollLineItem', line_item_data: line_item_data) }
  let(:items) { [mock_item] }

  describe '#build_wages_summary' do
    let(:perf_data) do
      {
        'wages' => {
          'salary' => { 'category' => 'salary_performance', 'amount' => 1000 },
          'salary_adjustments' => {
            'breakdowns' => [
              { 'category' => 'overtime', 'amount' => 200 }
            ]
          },
          'increments' => {
            'breakdowns' => [
              { 'category' => 'bonus', 'amount' => 100 }
            ]
          }
        }
      }
    end
    let(:reh_data) do
      {
        'wages' => {
          'salary' => { 'category' => 'salary_rehearsal', 'amount' => 500 },
          'salary_adjustments' => { 'breakdowns' => [] },
          'increments' => { 'breakdowns' => [] }
        }
      }
    end
    let(:perf_item) { double('PayrollLineItem', line_item_data: perf_data) }
    let(:reh_item) { double('PayrollLineItem', line_item_data: reh_data) }

    it 'calculates wages summary correctly' do
      result = subject.build_wages_summary([perf_item, reh_item])

      expect(result[:total]).to eq(1800.0)
      expect(result[:salary][:total]).to eq(1500.0)
      salary_breakdowns = result[:salary][:breakdowns]
      rehearsal = salary_breakdowns.find { |b| b[:category] == 'salary_rehearsal' }
      performance = salary_breakdowns.find { |b| b[:category] == 'salary_performance' }
      expect(performance[:amount].to_f).to eq(1000.0)
      expect(rehearsal[:amount].to_f).to eq(500.0)
      expect(result[:salary_adjustments][:total]).to eq(200)
      expect(result[:increments][:total]).to eq(100)
    end
  end

  describe '#build_additions_summary' do
    let(:line_item_data) do
      {
        'additions' => {
          'breakdowns' => [
            { 'category' => 'bonus', 'amount' => 300 },
            { 'category' => 'allowance', 'amount' => 150 }
          ]
        }
      }
    end

    it 'calculates additions summary correctly' do
      result = subject.build_additions_summary(items)

      expect(result[:total]).to eq(450)
      expect(result[:breakdowns]).to contain_exactly(
        { category: 'bonus', type: 'misc', amount: 300 },
        { category: 'allowance', type: 'misc', amount: 150 }
      )
    end
  end

  describe '#build_taxes_summary' do
    let(:line_item_data) do
      {
        'taxes' => {
          'breakdowns' => [
            { 'category' => 'federal', 'amount' => 200 },
            { 'category' => 'state', 'amount' => 100 }
          ]
        }
      }
    end

    it 'calculates taxes summary correctly' do
      result = subject.build_taxes_summary(items)

      expect(result[:total]).to eq(300)
      expect(result[:breakdowns]).to contain_exactly(
        { category: 'federal', type: 'tax', amount: 200 },
        { category: 'state', type: 'tax', amount: 100 }
      )
    end
  end

  describe '#build_reimbursements_summary' do
    let(:line_item_data) do
      {
        'reimbursements' => {
          'breakdowns' => [
            { 'category' => 'travel', 'amount' => 250 }
          ]
        }
      }
    end

    it 'calculates reimbursements summary correctly' do
      result = subject.build_reimbursements_summary(items)

      expect(result[:total]).to eq(250)
      expect(result[:breakdowns]).to contain_exactly(
        { category: 'travel', amount: 250 }
      )
    end
  end

  describe '#build_deductions_summary' do
    let(:union) { double('Union', code: 'SAG') }
    let(:line_item_data) do
      {
        'department' => SCREEN_ACTORS_GUILD,
        'deductions' => {
          'breakdowns' => [
            { 'category' => 'Union Dues', 'amount' => 50 },
            { 'category' => 'Health Fund', 'amount' => 100 }
          ]
        }
      }
    end

    before do
      allow(Union).to receive(:find_by).with(name: SCREEN_ACTORS_GUILD).and_return(union)
    end

    it 'maps deduction categories with union codes' do
      result = subject.build_deductions_summary(items)

      expect(result[:total]).to eq(150)
      expect(result[:breakdowns]).to contain_exactly(
        { category: SAG_DUES, type: 'union', amount: 50 },
        { category: SAG_HEALTH, type: 'union', amount: 100 }
      )
    end
  end

  describe '#build_employee_summary' do
    let(:line_item_data) do
      {
        'net_pay' => 1500,
        'wages' => { 'salary' => { 'performance_salary' => 2000 } },
        'deductions' => { 'breakdowns' => [] },
        'additions' => { 'breakdowns' => [] },
        'reimbursements' => { 'breakdowns' => [] },
        'taxes' => { 'breakdowns' => [] },
        'employer_fringe' => { 'breakdowns' => [] }
      }
    end

    it 'builds complete employee summary' do
      result = subject.build_employee_summary(items)

      expect(result[:count]).to eq(1)
      expect(result[:net_pay]).to eq(1500)
      expect(result).to have_key(:wages)
      expect(result).to have_key(:deductions)
      expect(result).to have_key(:additions)
      expect(result).to have_key(:reimbursements)
      expect(result).to have_key(:taxes)
      expect(result).to have_key(:employer_fringe)
    end

    context 'with empty items' do
      let(:items) { [] }

      it 'returns count zero' do
        result = subject.build_employee_summary(items)
        expect(result).to eq({ count: 0 })
      end
    end
  end

  describe '#build_vendor_contractor_summary' do
    let(:line_item_data) do
      {
        'net_pay' => 1000,
        'employer_fringe' => { 'breakdowns' => [] }
      }
    end
    let(:payee) { double('Payee', tax_profile: tax_profile) }
    let(:tax_profile) { double('TaxProfile', w9_data: { 'ein' => '12-3456789' }) }

    before do
      allow(Payee).to receive(:find_by).with(id: 123).and_return(payee)
      allow(mock_item).to receive(:line_item_data).and_return(line_item_data.merge('payee_id' => 123,
                                                                                   'full_name' => 'Test Vendor'))
    end

    it 'builds vendor/contractor summary' do
      result = subject.build_vendor_contractor_summary(items)

      expect(result[:count]).to eq(1)
      expect(result[:items][:total]).to eq(1000)
      expect(result[:payees]).to contain_exactly(
        hash_including(name: 'Test Vendor', amount: 1000.0)
      )
    end

    context 'with empty items' do
      let(:items) { [] }

      it 'returns empty hash' do
        result = subject.build_vendor_contractor_summary(items)
        expect(result).to eq({})
      end
    end
  end

  describe '#build_employer_fringe_summary' do
    let(:union) { double('Union', code: 'SAG') }
    let(:line_item_data) do
      {
        'employer_fringe' => {
          'breakdowns' => [
            { 'category' => 'Health fund', 'amount' => 200, 'union_name' => SCREEN_ACTORS_GUILD },
            { 'category' => 'Greenroom fee', 'amount' => 50, 'union_name' => nil }
          ]
        }
      }
    end

    before do
      allow(Union).to receive(:find_by).with(name: SCREEN_ACTORS_GUILD).and_return(union)
    end

    it 'maps fringe categories and types correctly' do
      result = subject.build_employer_fringe_summary(items)

      expect(result[:total]).to eq(250)
      expect(result[:breakdowns]).to contain_exactly(
        { category: SAG_HEALTH, amount: 200, type: 'union' },
        { category: 'Greenroom fee', amount: 50, type: 'fee' }
      )
    end
  end

  describe '#map_deduction_category' do
    let(:union) { double('Union', code: 'SAG') }
    let(:data) { { 'department' => SCREEN_ACTORS_GUILD } }

    before do
      allow(Union).to receive(:find_by).with(name: SCREEN_ACTORS_GUILD).and_return(union)
    end

    it 'maps union dues correctly' do
      result = subject.map_deduction_category('Union Dues', data)
      expect(result).to eq(SAG_DUES)
    end

    it 'maps health fund correctly' do
      result = subject.map_deduction_category('Health Fund', data)
      expect(result).to eq(SAG_HEALTH)
    end

    it 'returns original category for non-union' do
      result = subject.map_deduction_category('Other', { 'department' => 'Non-Union' })
      expect(result).to eq('Other')
    end
  end

  describe '#build_items_summary' do
    let(:line_item_data) { { 'net_pay' => 500 } }

    it 'builds items summary with fee category' do
      result = subject.build_items_summary(items)
      expect(result).to eq({ 'Fee' => 500 })
    end
  end

  describe '#build_payees_info' do
    let(:payee) { double('Payee', tax_profile: tax_profile) }
    let(:tax_profile) { double('TaxProfile', w9_data: { 'ssn' => '123-45-6789' }) }
    let(:line_item_data) do
      {
        'payee_id' => 123,
        'full_name' => 'John Doe',
        'net_pay' => 1000
      }
    end

    before do
      allow(Payee).to receive(:find_by).with(id: 123).and_return(payee)
    end

    it 'builds payee information correctly' do
      result = subject.build_payees_info(items)

      expect(result).to contain_exactly(
        hash_including(name: 'John Doe', amount: 1000.0)
      )
    end
  end
end
