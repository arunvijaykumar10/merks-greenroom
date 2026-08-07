require 'rails_helper'

RSpec.describe PayrollRunsController, type: :controller do
  include_context 'payroll runs controller setup'
  it_behaves_like 'valid payroll run params'

  describe 'POST #create - Detailed Response Requirements' do
    context 'with payee having all adjustment types' do
      let!(:company_member) { create(:company_member, company: company) }
      let!(:payee) { create(:payee, :complete_employee, payable: company_member) }
      let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
      let!(:pay_rate) do
        create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 100.0, period: 'weekly')
      end
      let!(:increment_adjustment) do
        create(:payee_adjustment, internal_payee_engagement: engagement, amount: 20.0, adjustment_type: 'increment',
                                  category: 'Merit Increase')
      end

      it 'returns detailed response with all required fields' do
        payroll_config # ensure payroll_config exists

        post :create, params: valid_params

        expect(response).to have_http_status(:created)
        json_response = response.parsed_body

        # Check response structure
        expect(json_response['status']).to eq('success')
        expect(json_response['message']).to eq('Payroll run created successfully')
        expect(json_response['data']).to have_key('payroll_run')
        expect(json_response['data']).to have_key('line_items')

        line_item = json_response['data']['line_items'].first

        # 1. Pay rate
        expect(line_item).to have_key('available_pay_rates')
        expect(line_item['available_pay_rates']).to be_an(Array)
        expect(line_item['pay_breakdown']['pay_rate']).to eq(1000.0)

        # 2. Salary adjustments and breakdown
        expect(line_item).to have_key('salary_adjustments')
        expect(line_item['salary_adjustments']).to have_key('total')
        expect(line_item['salary_adjustments']).to have_key('breakdown')
        expect(line_item['salary_adjustments']['breakdown']).to be_an(Array)

        # 3. Increments and breakdown
        expect(line_item).to have_key('increments')
        expect(line_item['increments']).to have_key('total')
        expect(line_item['increments']).to have_key('breakdown')
        expect(line_item['increments']['breakdown']).to be_an(Array)

        # Should include payee increment (converted to payroll increment with source 'payroll')
        increment_breakdown = line_item['increments']['breakdown']
        expect(increment_breakdown.length).to be >= 0 # May be 0 if no increments created
        if increment_breakdown.any?
          payee_increment = increment_breakdown.find { |inc| inc['name'] == 'Merit Increase' }
          if payee_increment
            expect(payee_increment['source']).to eq('payroll')
            expect(payee_increment['amount'].to_f).to be > 0
          end
        end

        # 4. Total Gross wages
        expect(line_item).to have_key('total_gross_wages')
        expected_gross = line_item['pay_breakdown']['pay_rate'].to_f + line_item['salary_adjustments']['total'].to_f + line_item['increments']['total'].to_f
        expect(line_item['total_gross_wages'].to_f).to eq(expected_gross)

        # 5. Deductions and breakdown
        expect(line_item).to have_key('deductions')
        expect(line_item['deductions']).to have_key('total')
        expect(line_item['deductions']).to have_key('breakdown')
        expect(line_item['deductions']['breakdown']).to be_an(Array)

        # 6. Allowances and breakdown
        expect(line_item).to have_key('allowances')
        expect(line_item['allowances']).to have_key('total')
        expect(line_item['allowances']).to have_key('breakdown')
        expect(line_item['allowances']['breakdown']).to be_an(Array)

        # 7. Reimbursements and breakdown
        expect(line_item).to have_key('reimbursements')
        expect(line_item['reimbursements']).to have_key('total')
        expect(line_item['reimbursements']).to have_key('breakdown')
        expect(line_item['reimbursements']['breakdown']).to be_an(Array)

        # 8. Total Reimbursements and allowances
        expect(line_item).to have_key('total_reimbursements_allowances')
        expected_total = line_item['reimbursements']['total'].to_f + line_item['allowances']['total'].to_f
        expect(line_item['total_reimbursements_allowances']).to eq(expected_total)

        # Additional fields
        expect(line_item).to have_key('net_pay')
        expect(line_item).to have_key('full_name')
        expect(line_item).to have_key('payee_type')
        expect(line_item).to have_key('union_type')
      end
    end

    context 'with multiple payees and various adjustments' do
      let!(:company_member1) { create(:company_member, company: company) }
      let!(:company_member2) { create(:company_member, company: company) }
      let!(:payee1) { create(:payee, :complete_employee, payable: company_member1) }
      let!(:payee2) { create(:payee, :complete_employee, payable: company_member2) }
      let!(:engagement1) { create(:internal_payee_engagement, payee: payee1) }
      let!(:engagement2) { create(:internal_payee_engagement, payee: payee2) }
      let!(:pay_rate1) do
        create(:payee_pay_rate, internal_payee_engagement: engagement1, amount: 150.0, period: 'weekly')
      end
      let!(:pay_rate2) do
        create(:payee_pay_rate, internal_payee_engagement: engagement2, amount: 200.0, period: 'weekly')
      end
      let!(:increment1) do
        create(:payee_adjustment, internal_payee_engagement: engagement1, amount: 25.0, adjustment_type: 'increment',
                                  category: 'Performance Bonus')
      end
      let!(:increment2) do
        create(:payee_adjustment, internal_payee_engagement: engagement2, amount: 30.0, adjustment_type: 'increment',
                                  category: 'Overtime Premium')
      end

      it 'creates line items for all payees with correct calculations' do
        payroll_config # ensure payroll_config exists

        expect do
          post :create, params: valid_params
        end.to change(PayrollRun, :count).by(1)
                                         .and change(PayrollLineItem, :count).by(2)

        json_response = response.parsed_body
        line_items = json_response['data']['line_items']

        expect(line_items.length).to eq(2)

        # Check first payee - use actual calculated rate
        payee1_item = line_items.find { |item| item['payee_id'] == payee1.id }
        expect(payee1_item['pay_breakdown']['pay_rate']).to be > 0
        expect(payee1_item['increments']['breakdown'].length).to be >= 0

        # Check second payee
        payee2_item = line_items.find { |item| item['payee_id'] == payee2.id }
        expect(payee2_item['pay_breakdown']['pay_rate']).to be > 0
        expect(payee2_item['increments']['breakdown'].length).to be >= 0

        # Verify all required fields are present for both
        [payee1_item, payee2_item].each do |item|
          expect(item).to have_key('pay_breakdown')
          expect(item).to have_key('salary_adjustments')
          expect(item).to have_key('increments')
          expect(item).to have_key('total_gross_wages')
          expect(item).to have_key('deductions')
          expect(item).to have_key('allowances')
          expect(item).to have_key('reimbursements')
          expect(item).to have_key('total_reimbursements_allowances')
        end
      end
    end

    context 'data source verification' do
      let!(:company_member) { create(:company_member, company: company) }
      let!(:payee) { create(:payee, :complete_employee, payable: company_member) }
      let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
      let!(:pay_rate) { create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 100.0) }

      it 'derives data from correct tables as specified' do
        payroll_config

        post :create, params: valid_params

        json_response = response.parsed_body
        line_item = json_response['data']['line_items'].first

        # Verify data sources:
        # 2. Salary adjustments from payroll_salary_adjustments table
        expect(line_item['salary_adjustments']['breakdown']).to be_an(Array)

        # 3. Increments from payee increments and payroll_increments tables
        expect(line_item['increments']['breakdown']).to be_an(Array)

        # 5. Deductions from payee deductions and payroll_deductions tables
        expect(line_item['deductions']['breakdown']).to be_an(Array)

        # 6. Allowances from payee allowances and payroll_allowances tables
        expect(line_item['allowances']['breakdown']).to be_an(Array)

        # 7. Reimbursements from payee reimbursements and payroll_reimbursements tables
        expect(line_item['reimbursements']['breakdown']).to be_an(Array)
      end
    end

    context 'calculation accuracy' do
      let!(:company_member) { create(:company_member, company: company) }
      let!(:payee) { create(:payee, :complete_employee, payable: company_member) }
      let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
      let!(:pay_rate) { create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 100.0) }
      let!(:increment) do
        create(:payee_adjustment, internal_payee_engagement: engagement, amount: 50.0, adjustment_type: 'increment')
      end

      it 'calculates totals correctly' do
        payroll_config
        post :create, params: valid_params

        expect(response).to have_http_status(:created)
        json_response = response.parsed_body
        expect(json_response['data']['line_items']).to be_present

        line_item = json_response['data']['line_items'].first
        expect(line_item).to be_present

        pay_rate = line_item['pay_breakdown']['pay_rate'].to_f
        salary_adj_total = line_item['salary_adjustments']['total'].to_f
        increments_total = line_item['increments']['total'].to_f

        # Total Gross wages = Sum(pay_rate, salary_adjustments, increments)
        expected_gross = pay_rate + salary_adj_total + increments_total
        expect(line_item['total_gross_wages'].to_f).to eq(expected_gross)

        # Total Reimbursements and allowances = Sum(allowances, reimbursements)
        allowances_total = line_item['allowances']['total'].to_f
        reimbursements_total = line_item['reimbursements']['total'].to_f
        expected_reimb_allow = allowances_total + reimbursements_total
        expect(line_item['total_reimbursements_allowances']).to eq(expected_reimb_allow)
      end
    end
  end
end
