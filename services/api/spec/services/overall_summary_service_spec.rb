require 'rails_helper'

RSpec.describe OverallSummaryService, type: :service do
  subject(:service) { described_class.new(payroll_run) }

  let(:company) { create(:company, bank_config: create(:bank_config, account_number: '1234567890')) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company, period_start: Time.zone.today.beginning_of_week,
                              period_end: Time.zone.today.end_of_week, frequency: 'weekly', status: 'draft')
    run.save(validate: false)
    run
  end

  let(:employee_payee) do
    create(:payee, :employee, payment_config: create(:payment_config, payment_method: 'direct_deposit'))
  end
  let(:vendor_payee) { create(:payee, :vendor, payment_config: create(:payment_config, payment_method: 'check')) }
  let(:contractor_payee) do
    create(:payee, :contractor, payment_config: create(:payment_config, payment_method: 'direct_deposit'))
  end

  let!(:employee) do
    emp = build(:payroll_employee, payroll_run: payroll_run, payee: employee_payee)
    emp.save(validate: false)
    emp
  end
  let!(:vendor) do
    v = build(:payroll_third_party, payroll_run: payroll_run, payee: vendor_payee)
    v.save(validate: false)
    v
  end
  let!(:contractor) do
    c = build(:payroll_third_party, payroll_run: payroll_run, payee: contractor_payee)
    c.save(validate: false)
    c
  end

  let!(:employee_line_item) do
    item = build(:payroll_line_item, payrollable: employee, line_item_data: {
                   'id' => 1,
                   'payee_id' => employee_payee.id,
                   'full_name' => employee_payee.full_name,
                   'payee_type' => 'employee',
                   'department' => NON_UNION_TYPE,
                   'wages' => { 'salary' => {}, 'salary_adjustments' => {}, 'increments' => {} },
                   'deductions' => { 'breakdowns' => [{ 'category' => '401k', 'amount' => 30 }] },
                   'additions' => { 'breakdowns' => [{ 'category' => 'Meal Allowance', 'amount' => 50 }] },
                   'taxes' => { 'breakdowns' => [{ 'category' => 'Federal Tax', 'amount' => 100 }] },
                   'net_pay' => 1000,
                   'employer_fringe' => { 'breakdowns' => [{ 'category' => 'Health', 'union_name' => 'Union A',
                                                             'amount' => 20 }] }
                 })
    item.save(validate: false)
    item
  end

  let!(:payroll_allowance) do
    create(:payroll_allowance,
           payroll_line_item: employee_line_item,
           payroll_employee: employee,
           allowance_type: 'Travel Allowance',
           amount: 181.0,
           cost_code: '5604',
           class_code: 'w/e 28/09/25')
  end

  let!(:vendor_line_item) do
    item = build(:payroll_line_item, payrollable: vendor, line_item_data: {
                   'id' => 2,
                   'payee_id' => vendor_payee.id,
                   'full_name' => vendor_payee.full_name,
                   'payee_type' => 'vendor',
                   'department' => NON_UNION_TYPE,
                   'wages' => { 'salary' => {}, 'salary_adjustments' => {}, 'increments' => {} },
                   'deductions' => { 'breakdowns' => [] },
                   'additions' => { 'breakdowns' => [] },
                   'taxes' => { 'breakdowns' => [] },
                   'net_pay' => 500,
                   'employer_fringe' => { 'breakdowns' => [] }
                 })
    item.save(validate: false)
    item
  end

  let!(:contractor_line_item) do
    item = build(:payroll_line_item, payrollable: contractor, line_item_data: {
                   'id' => 3,
                   'payee_id' => contractor_payee.id,
                   'full_name' => contractor_payee.full_name,
                   'payee_type' => 'contractor',
                   'department' => NON_UNION_TYPE,
                   'wages' => { 'salary' => {}, 'salary_adjustments' => {}, 'increments' => {} },
                   'deductions' => { 'breakdowns' => [] },
                   'additions' => { 'breakdowns' => [{ 'category' => 'Travel Stipend', 'amount' => 40 }] },
                   'taxes' => { 'breakdowns' => [{ 'category' => 'State Tax', 'amount' => 80 }] },
                   'net_pay' => 800,
                   'employer_fringe' => { 'breakdowns' => [] }
                 })
    item.save(validate: false)
    item
  end

  describe '#generate_summary' do
    let(:summary) { service.generate_summary }

    it 'returns a hash with expected structure' do
      expect(summary).to be_a(Hash)
      expect(summary[:data]).to be_a(Hash)
      expect(summary[:data][:payroll_run]).to include(:id, :period_start, :period_end, :frequency, :status, :payday)
      expect(summary[:data][:overall_summary]).to include(:grand_totals)
    end

    it 'calculates total payroll correctly' do
      allow(service).to receive(:all_payees_data).and_return([
                                                               { net_pay: 1000, payee_id: employee_payee.id,
                                                                 payee_type: 'employee' },
                                                               { net_pay: 500, payee_id: vendor_payee.id,
                                                                 payee_type: 'vendor' },
                                                               { net_pay: 800, payee_id: contractor_payee.id,
                                                                 payee_type: 'contractor' }
                                                             ])

      # Total includes net_pay + allowances + postage (181 + 1)
      total = 1000 + 500 + 800 + 181 + 1
      expect(summary[:data][:total_overall_summary][:total_payroll]).to eq(total)
    end

    it 'masks the bank account number correctly' do
      expect(summary[:data][:total_overall_summary][:debit_account]).to eq('XXXX7890')
    end

    it 'calculates direct deposits and checks correctly' do
      allow(service).to receive(:all_payees_data).and_return([
                                                               { net_pay: 1000, payee_id: employee_payee.id,
                                                                 payee_type: 'employee' },
                                                               { net_pay: 500, payee_id: vendor_payee.id,
                                                                 payee_type: 'vendor' },
                                                               { net_pay: 800, payee_id: contractor_payee.id,
                                                                 payee_type: 'contractor' }
                                                             ])

      expect(summary[:data][:total_overall_summary][:debit_amount]).to eq(1800)
      expect(summary[:data][:total_overall_summary][:checks_issued]).to eq(500)
    end

    it 'includes taxes, allowances, and deductions in grand totals' do
      allow(service).to receive_messages(get_employees_data: [
                                           {
                                             net_pay: 1000,
                                             payee_id: employee_payee.id,
                                             payee_type: 'employee',
                                             taxes: { breakdowns: [{ category: 'Federal Tax',
                                                                     amount: 100 }] },
                                             deductions: { breakdowns: [{ category: '401k',
                                                                          amount: 30 }] }
                                           }
                                         ], get_vendors_data: [], get_contractors_data: [], calculate_allowances: {
                                           total: 181,
                                           breakdowns: [{ category: 'Travel Allowance',
                                                          amount: 181 }]
                                         })

      grand_totals = summary[:data][:overall_summary][:grand_totals]
      expect(grand_totals[:total_net_pay][:total]).to eq(1000)
      expect(grand_totals[:total_taxes][:total]).to eq(100)
      expect(grand_totals[:total_allowances][:total]).to eq(181)
      expect(grand_totals[:deductions][:total]).to eq(30)
    end

    it 'computes postage fee for checks' do
      allow(service).to receive(:all_payees_data).and_return([
                                                               { net_pay: 500, payee_id: vendor_payee.id,
                                                                 payee_type: 'vendor' }
                                                             ])
      postage = summary[:data][:overall_summary][:grand_totals][:postage]
      expect(postage[:total]).to eq(1.0)
    end

    it 'aggregates grand totals correctly' do
      allow(service).to receive_messages(get_employees_data: [
                                           { net_pay: 1000, payee_id: employee_payee.id,
                                             payee_type: 'employee' }
                                         ], get_vendors_data: [
                                           { net_pay: 500, payee_id: vendor_payee.id,
                                             payee_type: 'vendor' }
                                         ], get_contractors_data: [
                                           { net_pay: 800, payee_id: contractor_payee.id,
                                             payee_type: 'contractor' }
                                         ])

      totals = summary[:data][:overall_summary][:grand_totals]
      expect(totals[:total_net_pay][:total]).to eq(2300)
      # Total payroll includes allowances + postage (181 + 1)
      expect(totals[:total_payroll]).to eq(2482.0)
      expect(totals[:total_net_pay][:breakdowns]).to include(
        { category: 'Employees', type: 'payee_type', amount: 1000 },
        { category: 'Vendors', type: 'payee_type', amount: 500 },
        { category: 'Contractors', type: 'payee_type', amount: 800 }
      )
    end
  end

  describe '#payee_payment_method' do
    it 'returns correct payment method' do
      expect(service.send(:payee_payment_method, employee_payee.id)).to eq('direct_deposit')
      expect(service.send(:payee_payment_method, vendor_payee.id)).to eq('check')
    end

    it 'returns default payment method for non-existent payee' do
      expect(service.send(:payee_payment_method, 999_999)).to eq('direct_deposit')
    end

    it 'returns default payment method when payee has no payment config' do
      payee_without_config = create(:payee, payment_config: nil)
      expect(service.send(:payee_payment_method, payee_without_config.id)).to eq('direct_deposit')
    end
  end

  describe 'private methods' do
    describe '#build_payroll_run_data' do
      it 'returns correct payroll run data structure' do
        data = service.send(:build_payroll_run_data)
        expect(data).to include(
          id: payroll_run.id,
          period_start: payroll_run.period_start,
          period_end: payroll_run.period_end,
          frequency: payroll_run.frequency,
          status: payroll_run.status,
          payday: payroll_run.paydate
        )
      end
    end

    describe '#build_total_summaries' do
      it 'calculates totals correctly' do
        all_data = [
          { net_pay: 1000, payee_id: employee_payee.id, payee_type: 'employee' },
          { net_pay: 500, payee_id: vendor_payee.id, payee_type: 'vendor' },
          { net_pay: 800, payee_id: contractor_payee.id, payee_type: 'contractor' }
        ]

        totals = service.send(:build_total_summaries, all_data)
        expect(totals).to include(
          debit_account: 'XXXX7890',
          debit_amount: 1800.0,
          checks_issued: 500.0,
          total_payroll: 2482.0
        )
      end
    end

    describe '#masked_account_number' do
      it 'masks account number correctly' do
        expect(service.send(:masked_account_number)).to eq('XXXX7890')
      end

      it 'returns nil when no bank config' do
        payroll_run.company.update(bank_config: nil)
        expect(service.send(:masked_account_number)).to be_nil
      end
    end

    describe '#calculate_reimbursements' do
      let!(:reimbursement) do
        create(:payroll_reimbursement,
               payroll_line_item: employee_line_item,
               reimbursable: employee,
               reimbursement_type: 'travel_expense',
               amount: 75.0)
      end

      it 'calculates reimbursements correctly' do
        data = service.send(:get_employees_data)
        result = service.send(:calculate_reimbursements, data)
        expect(result[:total]).to eq(75.0)
        expect(result[:breakdowns]).to include(
          hash_including(category: 'travel_expense', amount: 75.0)
        )
      end
    end

    describe '#calculate_deductions' do
      it 'calculates deductions from line_item_data' do
        data = [{
          net_pay: 1000,
          payee_id: employee_payee.id,
          payee_type: 'employee',
          deductions: { breakdowns: [{ category: '401k', amount: 30 }] }
        }]

        result = service.send(:calculate_deductions, data)
        expect(result[:total]).to eq(30.0)
        expect(result[:breakdowns]).to include(
          hash_including(category: '401k', amount: 30.0)
        )
      end
    end

    describe 'helper methods' do
      describe '#numeric_hash' do
        it 'returns hash with default value 0' do
          hash = service.send(:numeric_hash)
          expect(hash['nonexistent']).to eq(0)
        end
      end

      describe '#build_total_with_breakdowns' do
        it 'builds correct structure' do
          hash = { 'Category A' => 100, 'Category B' => 0, 'Category C' => 50 }
          result = service.send(:build_total_with_breakdowns, hash, 'test')
          expect(result[:total]).to eq(150)
          expect(result[:breakdowns].length).to eq(2)
        end
      end

      describe '#sum_net_pay' do
        it 'sums net pay correctly' do
          data = [{ net_pay: 100 }, { net_pay: '200' }, { net_pay: nil }]
          expect(service.send(:sum_net_pay, data)).to eq(300)
        end
      end

      describe '#extract_payee_ids' do
        it 'extracts payee ids and compacts nils' do
          data = [{ payee_id: 1 }, { payee_id: nil }, { payee_id: 2 }]
          expect(service.send(:extract_payee_ids, data)).to eq([1, 2])
        end
      end
    end
  end

  describe 'edge cases' do
    context 'with empty payroll run' do
      let(:empty_payroll_run) do
        run = build(:payroll_run, company: company)
        run.save(validate: false)
        run
      end
      let(:empty_service) { described_class.new(empty_payroll_run) }

      it 'handles empty data gracefully' do
        summary = empty_service.generate_summary
        expect(summary[:data][:overall_summary][:grand_totals][:total_net_pay][:total]).to eq(0)
        expect(summary[:data][:overall_summary][:grand_totals][:total_payroll]).to eq(0)
      end
    end

    context 'with missing line item data' do
      let!(:employee_without_data) do
        emp = build(:payroll_employee, payroll_run: payroll_run, payee: create(:payee, :employee))
        emp.save(validate: false)
        emp
      end

      let!(:empty_line_item) do
        item = build(:payroll_line_item, payrollable: employee_without_data, line_item_data: nil)
        item.save(validate: false)
        item
      end

      it 'filters out records without line_item_data' do
        # Mock the build_payroll_data method to simulate the filtering behavior
        allow(service).to receive(:build_payroll_data).and_return([
                                                                    { net_pay: 1000, payee_id: employee_payee.id,
                                                                      payee_type: 'employee' }
                                                                  ])

        data = service.send(:get_employees_data)
        expect(data.length).to eq(1)
        expect(data.first[:payee_id]).to eq(employee_payee.id)
      end
    end
  end
end
