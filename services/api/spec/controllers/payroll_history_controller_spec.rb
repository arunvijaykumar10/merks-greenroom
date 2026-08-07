require 'rails_helper'

RSpec.describe PayrollHistoryController, type: :controller do
  include_context 'payroll controller setup'

  describe 'GET #index' do
    let!(:payroll_summary) { create(:payroll_summary, payroll_run: payroll_run) }
    let!(:older_payroll_run) do
      run = build(:payroll_run, company: company, created_at: 1.day.ago)
      run.save(validate: false)
      run
    end
    let!(:older_summary) { create(:payroll_summary, payroll_run: older_payroll_run) }

    it 'returns payroll history for the company' do
      get :index, params: { company_id: company.id }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body

      expect(json_response).to be_an(Array)
      expect(json_response.length).to eq(2)
    end

    it 'returns payroll runs in descending order by created_at' do
      get :index, params: { company_id: company.id }

      json_response = response.parsed_body
      expect(json_response.first['id']).to eq(payroll_run.id)
      expect(json_response.last['id']).to eq(older_payroll_run.id)
    end

    it 'includes payroll summary data as line_items' do
      get :index, params: { company_id: company.id }

      json_response = response.parsed_body
      payroll_item = json_response.find { |item| item['id'] == payroll_run.id }

      expect(payroll_item).to have_key('line_items')
      expect(payroll_item['line_items']).to eq(payroll_summary.summary_data)
    end

    it 'handles payroll runs without summary data' do
      payroll_run_without_summary = build(:payroll_run, company: company)
      payroll_run_without_summary.save(validate: false)

      get :index, params: { company_id: company.id }

      json_response = response.parsed_body
      item_without_summary = json_response.find { |item| item['id'] == payroll_run_without_summary.id }

      expect(item_without_summary['line_items']).to eq({})
    end

    it 'returns 404 when company not found' do
      get :index, params: { company_id: 999_999 }

      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'GET #all_payroll_runs' do
    let(:super_admin) { create(:user_profile, super_admin: true) }
    let(:regular_user) { create(:user_profile, super_admin: false) }
    let(:company1) { create(:company, name: 'Company One') }
    let(:company2) { create(:company, name: 'Company Two') }
    let!(:payroll_run1) do
      run = build(:payroll_run, company: company1)
      run.save(validate: false)
      run
    end
    let!(:payroll_run2) do
      run = build(:payroll_run, company: company2)
      run.save(validate: false)
      run
    end

    before do
      allow(Current).to receive(:user_profile).and_return(current_user)
    end

    context 'when user is super admin' do
      let(:current_user) { super_admin }

      it 'returns all companies with their payroll runs' do
        get :all_payroll_runs

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response.length).to be >= 2

        company_names = json_response.map { |item| item['company']['name'] }
        expect(company_names).to include('Company One', 'Company Two')
      end

      it 'includes company information and payroll runs' do
        get :all_payroll_runs

        json_response = response.parsed_body
        first_company = json_response.first

        expect(first_company).to have_key('company')
        expect(first_company).to have_key('payroll_runs')
        expect(first_company['company']).to have_key('id')
        expect(first_company['company']).to have_key('name')
      end
    end

    context 'when user is not super admin' do
      let(:current_user) { regular_user }

      it 'returns forbidden status' do
        get :all_payroll_runs

        expect(response).to have_http_status(:found)
      end
    end

    context 'when user is not authenticated' do
      let(:current_user) { nil }

      it 'returns unauthorized status' do
        get :all_payroll_runs

        expect(response).to have_http_status(:unauthorized)
      end
    end
  end
end
