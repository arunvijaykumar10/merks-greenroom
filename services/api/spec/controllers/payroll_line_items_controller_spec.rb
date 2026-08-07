require 'rails_helper'

RSpec.describe PayrollLineItemsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company) }
  let(:payroll_config) { create(:payroll_config, company: company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company, payroll_config: payroll_config)
    run.save(validate: false)
    run
  end

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    allow(controller).to receive(:authorize).and_return(true)
    allow(controller).to receive(:policy_scope) do |scope|
      if scope == Company
        Company.where(id: company.id)
      else
        scope
      end
    end
  end

  describe 'GET #index' do
    let!(:company_member) { create(:company_member, company: company) }
    let!(:payee) { create(:payee, payable: company_member) }
    let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
    let!(:union) { create(:union, name: 'IATSE') }
    let!(:union_config) { create(:payee_union_config, internal_payee_engagement: engagement, union_association: union) }
    let!(:pay_rate) { create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 50.0) }
    let!(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee, base_rate: 50.0)
      employee.save(validate: false)
      employee
    end
    let!(:line_item) { payroll_employee.payroll_line_item }

    it 'returns all line items for the payroll run' do
      get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body

      expect(json_response['status']).to eq('success')
      expect(json_response['data']['line_items']).to be_an(Array)
      expect(json_response['data']['line_items'].length).to eq(1)

      line_item_data = json_response['data']['line_items'].first
      expect(line_item_data['full_name']).to eq(payee.full_name)
      expect(line_item_data['union_type']).to eq('IATSE')
      expect(line_item_data['pay_rate']).to eq('50.0')
    end
  end

  describe 'GET #show' do
    let!(:company_member) { create(:company_member, company: company) }
    let!(:payee) { create(:payee, payable: company_member) }
    let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
    let!(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee, base_rate: 40.0)
      employee.save(validate: false)
      employee
    end
    let!(:line_item) { payroll_employee.payroll_line_items.first }

    it 'returns detailed line item data' do
      get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id, id: line_item.id }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body

      expect(json_response['status']).to eq('success')
      line_item_data = json_response['data']['line_item']

      expect(line_item_data['pay_rate']).to eq('40.0')
      expect(line_item_data).to have_key('salary_adjustments')
      expect(line_item_data).to have_key('increments')
      expect(line_item_data).to have_key('total_gross_wages')
      expect(line_item_data).to have_key('deductions')
      expect(line_item_data).to have_key('allowances')
      expect(line_item_data).to have_key('reimbursements')
      expect(line_item_data).to have_key('total_reimbursements_allowances')
    end
  end

  describe 'POST #populate_data' do
    let!(:company_member) { create(:company_member, company: company) }
    let!(:payee) { create(:payee, payable: company_member) }
    let!(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee, base_rate: 50.0)
      employee.save(validate: false)
      employee
    end
    let!(:line_item) { payroll_employee.payroll_line_items.first }

    before do
      allow_any_instance_of(PayrollLineItem).to receive(:populate_line_item_data!)
    end

    it 'populates data for payroll employees' do
      post :populate_data, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: true
      }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
      expect(json_response['data']['populated_count']).to eq(1)
      expect(json_response['data']['errors']).to be_empty
    end

    it 'prevents population for processed payroll runs' do
      payroll_run.update!(status: 'paid')

      post :populate_data, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: true
      }

      expect(response).to have_http_status(:unprocessable_content)
      json_response = response.parsed_body
      expect(json_response['error']).to eq('Cannot modify line item data for completed payroll runs')
    end

    it 'requires payrollable type parameter' do
      post :populate_data, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id
      }

      expect(response).to have_http_status(:unprocessable_content)
      json_response = response.parsed_body
      expect(json_response['error']).to eq('Must specify payroll_employee, payroll_third_party, or payroll_one_time_payee parameter')
    end

    it 'handles populate_line_item_data errors' do
      allow_any_instance_of(PayrollLineItem).to receive(:populate_line_item_data!).and_raise(StandardError.new('Population failed'))

      post :populate_data, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: true
      }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['data']['populated_count']).to eq(0)
      expect(json_response['data']['errors'].length).to eq(1)
      expect(json_response['data']['errors'].first).to include('Failed to populate line item')
    end
  end

  describe 'error handling' do
    it 'returns 404 when company not found' do
      get :index, params: { company_id: 999_999, payroll_run_id: payroll_run.id }

      expect(response).to have_http_status(:not_found)
      json_response = response.parsed_body
      expect(json_response['error']).to eq('Company not found')
    end

    it 'returns 404 for non-existent payroll run' do
      get :index, params: { company_id: company.id, payroll_run_id: 999_999 }

      expect(response).to have_http_status(:not_found)
      json_response = response.parsed_body
      expect(json_response['error']).to eq('Payroll run not found')
    end

    it 'returns 404 for non-existent line item' do
      get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id, id: 999_999 }

      expect(response).to have_http_status(:not_found)
      json_response = response.parsed_body
      expect(json_response['error']).to eq('Line item not found')
    end
  end
end
