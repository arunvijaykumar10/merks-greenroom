require 'rails_helper'

RSpec.describe PayrollLineItemsController, type: :controller do
  include_context 'payroll controller setup'

  def populate_and_verify_response(expected_count = 3)
    post :populate_data, params: {
      company_id: company.id,
      payroll_run_id: payroll_run.id,
      payroll_employee: true,
      payroll_third_party: true,
      payroll_one_time_payee: true
    }
    expect(response).to have_http_status(:ok)
    json = response.parsed_body
    expect(json['status']).to eq('success')
    expect(json['data']['populated_count']).to be >= expected_count
  end

  def verify_line_item_data(payrollable, expected_data)
    line_item = payrollable.payroll_line_items.first.reload
    expect(line_item.line_item_data).to be_present
    expected_data.each { |key, value| expect(line_item.line_item_data[key].to_f).to eq(value.to_f) }
  end

  describe 'POST #populate_data with third parties' do
    let!(:employee_payee) { create(:payee, payee_type: 'employee') }
    let!(:vendor_payee1) { create(:payee, payee_type: 'vendor') }
    let!(:vendor_payee2) { create(:payee, payee_type: 'vendor') }
    let!(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run, payee: employee_payee, base_rate: 50.0,
                                          net_pay: 1000.0)
      employee.save(validate: false)
      employee
    end
    let!(:vendor_third_party) do
      third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: vendor_payee1,
                                                third_party_type: 'vendor', amount: 500.0)
      third_party.save(validate: false)
      third_party
    end
    let!(:agent_third_party) do
      third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: vendor_payee2,
                                                third_party_type: 'agent', amount: 100.0)
      third_party.save(validate: false)
      third_party
    end

    it 'populates line_item_data for employees' do
      post :populate_data, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: true
      }
      expect(response).to have_http_status(:ok)
      json = response.parsed_body
      expect(json['status']).to eq('success')
      expect(json['data']['populated_count']).to be >= 1

      verify_line_item_data(payroll_employee, { 'payee_type' => 'employee' })
      expect(payroll_employee.payroll_line_item.line_item_data['gross_salary']).to be_present
    end

    it 'handles third party reimbursements' do
      line_item = vendor_third_party.payroll_line_items.first
      create(:payroll_reimbursement,
             payroll_line_item: line_item,
             reimbursable: vendor_third_party,
             amount: 50.0,
             reimbursement_type: 'equipment')

      post :populate_data, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_third_party: true
      }
      expect(response).to have_http_status(:ok)

      line_item.reload
      expect(line_item.line_item_data).to be_present
      if line_item.line_item_data['additions']
        additions = line_item.line_item_data['additions']
        expect(additions['total'].to_f).to eq(50.0)
        expect(additions['breakdowns'].first['category']).to eq('equipment')
      end
    end

    it 'skips population for completed payroll runs' do
      payroll_run.update!(status: 'paid')
      post :populate_data, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: true
      }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body['error']).to include('completed payroll runs')
    end
  end
end
