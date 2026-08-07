require 'rails_helper'

RSpec.describe UnionSummariesController, type: :controller do
  let(:user) { create(:user, super_admin: true) }
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:service_result) { { data: { payroll_run: { id: payroll_run.id } } } }
  let(:service_double) { double(call: service_result) }

  before do
    allow(controller).to receive(:require_authentication)
    allow(UnionSummaryReportService).to receive(:new).and_return(service_double)
  end

  describe 'GET #show' do
    context 'when user is authorized and payroll summary exists' do
      let!(:payroll_summary) { create(:payroll_summary, payroll_run: payroll_run) }

      before do
        allow(controller).to receive(:current_user).and_return(user)
        allow(Current).to receive(:user_profile).and_return(user)
      end

      it 'returns success response' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }
        expect(response).to have_http_status(:ok)
      end

      it 'calls UnionSummaryReportService with correct payroll_run and summary data' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }
        expect(UnionSummaryReportService).to have_received(:new).with(
          payroll_run: payroll_run,
          payroll_summary_data: payroll_summary.summary_data
        )
      end

      it 'renders the service result as JSON' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }
        expect(response.parsed_body).to eq(service_result.deep_stringify_keys)
      end
    end
  end
end
