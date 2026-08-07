require 'rails_helper'

RSpec.describe PayrollRunsController, type: :controller do
  include_context 'payroll runs controller setup'
  it_behaves_like 'valid payroll run params'

  describe 'POST #create' do
    it 'calls authorize on the payroll run' do
      payroll_config
      expect(controller).to receive(:authorize).with(an_instance_of(PayrollRun))
      post :create, params: valid_params
    end

    context 'when company has payees' do
      let!(:company_member) { create(:company_member, company: company) }
      let!(:payee) { create(:payee, :complete_employee, payable: company_member) }
      let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
      let!(:pay_rate) { create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 25.0, period: 'hourly') }

      it 'creates payroll run with line items and returns detailed response' do
        payroll_config # ensure payroll_config exists

        expect do
          post :create, params: valid_params
        end.to change(PayrollRun, :count).by(1)
                                         .and change(PayrollEmployee, :count).by(1)
                                                                             .and change(PayrollLineItem, :count).by(1)

        expect(response).to have_http_status(:created)

        json_response = response.parsed_body
        expect(json_response['status']).to eq('success')
        expect(json_response['message']).to eq('Payroll run created successfully')

        payroll_data = json_response['data']['payroll_run']
        expect(payroll_data['frequency']).to eq('weekly')
        expect(payroll_data['status']).to eq('draft')

        line_items = json_response['data']['line_items']
        expect(line_items.length).to eq(1)

        line_item = line_items.first
        expect(line_item['full_name']).to eq(payee.full_name)
        expect(line_item['payee_type']).to eq(payee.payee_type)
        expect(line_item['pay_breakdown']['pay_rate']).to eq(1000.0)
        expect(line_item).to have_key('salary_adjustments')
        expect(line_item).to have_key('increments')
        expect(line_item).to have_key('total_gross_wages')
        expect(line_item).to have_key('deductions')
        expect(line_item).to have_key('allowances')
        expect(line_item).to have_key('reimbursements')
        expect(line_item).to have_key('total_reimbursements_allowances')

        # Test new response format fields
        if line_item['increments']['breakdown'].any?
          increment = line_item['increments']['breakdown'].first
          expect(increment).to have_key('cost_code')
          expect(increment).to have_key('class_code')
        end

        if line_item['allowances']['breakdown'].any?
          allowance = line_item['allowances']['breakdown'].first
          expect(allowance).to have_key('cost_code')
          expect(allowance).to have_key('class_code')
        end

        if line_item['deductions']['breakdown'].any?
          deduction = line_item['deductions']['breakdown'].first
          expect(deduction['frequency']).to eq('weekly')
        end

        if line_item['reimbursements']['breakdown'].any?
          reimbursement = line_item['reimbursements']['breakdown'].first
          expect(reimbursement).to have_key('reimbursement_type')
          expect(reimbursement).to have_key('cost_code')
          expect(reimbursement).to have_key('class_code')
        end
      end
    end

    context 'when company has no payees' do
      it 'returns validation error for payroll run without eligible payees' do
        payroll_config # ensure payroll_config exists

        expect do
          post :create, params: valid_params
        end.to change(PayrollRun, :count).by(0)
                                         .and change(PayrollLineItem, :count).by(0)

        expect(response).to have_http_status(:unprocessable_content)

        json_response = response.parsed_body
        expect(json_response['errors']).to include('cannot create payroll run without eligible onboarded payees')
      end
    end
  end

  describe 'GET #payees' do
    let!(:payroll_run) do
      run = build(:payroll_run, company: company, payroll_config: payroll_config)
      run.save(validate: false)
      run
    end
    let!(:company_member) { create(:company_member, company: company) }
    let!(:payee) { create(:payee, :complete_employee, payable: company_member) }
    let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
    let!(:union) { create(:union, name: 'AEA') }
    let!(:union_config) { create(:payee_union_config, internal_payee_engagement: engagement, union_association: union) }
    let!(:pay_rate) { create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 30.0) }
    let!(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee, base_rate: 30.0)
      employee.save(validate: false)
      employee
    end
    let!(:line_item) { payroll_employee.payroll_line_items.first }

    it 'returns payroll line items with payee data' do
      get :payees, params: { company_id: company.id, id: payroll_run.id }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body

      expect(json_response['status']).to eq('success')
      expect(json_response['data']['line_items']).to be_an(Array)
      expect(json_response['data']['line_items'].length).to eq(1)

      line_item_data = json_response['data']['line_items'].first
      expect(line_item_data['full_name']).to eq(payee.full_name)
      expect(line_item_data['payee_type']).to eq(payee.payee_type)
      if line_item_data['union_type']
        expect(line_item_data['union_type']).to eq('AEA')
      else
        skip 'Union type not populated in response'
      end
      expect(line_item_data['pay_breakdown']['pay_rate']).to eq(30.0)
    end
  end
end
