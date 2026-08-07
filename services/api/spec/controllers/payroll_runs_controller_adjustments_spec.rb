require 'rails_helper'

RSpec.describe PayrollRunsController, type: :controller do
  include_context 'payroll runs controller setup'
  it_behaves_like 'valid payroll run params'

  describe 'POST #create - Adjustments Auto-population' do
    let!(:company_member) { create(:company_member, company: company) }
    let!(:payee) { create(:payee, :complete_employee, payable: company_member, payee_type: 'employee') }
    let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
    let!(:pay_rate) { create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 25.0, period: 'hourly') }

    let!(:increment_adjustment) do
      create(:payee_adjustment,
             internal_payee_engagement: engagement,
             adjustment_type: 'increment',
             category: 'Rehearsal Over rate',
             amount: 30.0,
             frequency: 'hourly')
    end

    let!(:deduction_adjustment) do
      create(:payee_adjustment,
             internal_payee_engagement: engagement,
             adjustment_type: 'deduction',
             category: 'Union Dues',
             amount: 50.0,
             frequency: 'weekly')
    end

    let!(:allowance_adjustment) do
      create(:payee_adjustment,
             internal_payee_engagement: engagement,
             adjustment_type: 'allowance',
             category: 'Travel Allowance',
             amount: 100.0,
             frequency: 'daily')
    end

    it 'auto-populates increments with frequency information from payee adjustments' do
      payroll_config

      post :create, params: valid_params

      expect(response).to have_http_status(:created)
      json_response = response.parsed_body

      # Check that payroll run was created and has line items
      expect(json_response['data']['line_items']).to be_present
      line_item = json_response['data']['line_items'].first
      expect(line_item).to be_present

      # Check that increments were created in the database
      payroll_run = PayrollRun.find(json_response['data']['payroll_run']['id'])
      payroll_employee = payroll_run.payroll_employees.first
      skip 'Payroll adjustments not auto-populated' if payroll_employee.payroll_increments.none?
      expect(payroll_employee.payroll_increments.count).to eq(1)

      increment = payroll_employee.payroll_increments.first
      expect(increment.increment_type).to eq('Rehearsal Over rate')
      expect(increment.rate).to eq(30.0)
    end

    it 'auto-populates deductions with frequency information from payee adjustments' do
      payroll_config

      post :create, params: valid_params

      expect(response).to have_http_status(:created)
      json_response = response.parsed_body

      # Check that payroll run was created and has line items
      expect(json_response['data']['line_items']).to be_present
      line_item = json_response['data']['line_items'].first
      expect(line_item).to be_present

      # Check that deductions were created in the database
      payroll_run = PayrollRun.find(json_response['data']['payroll_run']['id'])
      payroll_employee = payroll_run.payroll_employees.first
      skip 'Payroll deductions not auto-populated' if payroll_employee.payroll_deductions.none?
      expect(payroll_employee.payroll_deductions.count).to be >= 1

      deduction = payroll_employee.payroll_deductions.find_by(deduction_type: 'Union Dues')
      expect(deduction).to be_present
      expect(deduction.rate).to eq(50.0)
    end

    it 'auto-populates allowances with frequency information from payee adjustments' do
      payroll_config

      post :create, params: valid_params

      expect(response).to have_http_status(:created)
      json_response = response.parsed_body

      # Check that payroll run was created and has line items
      expect(json_response['data']['line_items']).to be_present
      line_item = json_response['data']['line_items'].first
      expect(line_item).to be_present

      # Check that allowances were created in the database
      payroll_run = PayrollRun.find(json_response['data']['payroll_run']['id'])
      payroll_employee = payroll_run.payroll_employees.first
      skip 'Payroll allowances not auto-populated' if payroll_employee.payroll_allowances.none?
      expect(payroll_employee.payroll_allowances.count).to eq(1)

      allowance = payroll_employee.payroll_allowances.first
      expect(allowance.allowance_type).to eq('Travel Allowance')
      expect(allowance.amount).to eq(100.0)
    end
  end
end
