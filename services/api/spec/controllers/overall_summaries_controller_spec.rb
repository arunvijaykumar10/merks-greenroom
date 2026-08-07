require 'rails_helper'

RSpec.describe OverallSummariesController, type: :controller do
  include_context 'payroll controller setup'

  describe 'GET #show' do
    let(:summary_data) do
      {
        data: {
          payroll_run: {
            id: payroll_run.id,
            period_start: payroll_run.period_start.to_s,
            period_end: payroll_run.period_end.to_s,
            frequency: payroll_run.frequency,
            status: payroll_run.status,
            payday: payroll_run.paydate.to_s
          },
          total_overall_summary: {
            debit_account: 'XXXX1234',
            debit_amount: 1000.0,
            checks_issued: 500.0,
            total_payroll: 1500.0
          },
          overall_summary: {
            grand_totals: {
              total_net_pay: {
                total: 1500.0,
                breakdowns: [
                  { category: 'Employees', type: 'payee_type', amount: 1000.0 },
                  { category: 'Vendors', type: 'payee_type', amount: 500.0 },
                  { category: 'Contractors', type: 'payee_type', amount: 0.0 }
                ]
              },
              total_payroll: 1500.0
            }
          }
        }
      }
    end

    context 'when payroll summary exists' do
      let!(:payroll_summary) { create(:payroll_summary, payroll_run: payroll_run) }

      before do
        allow_any_instance_of(OverallSummaryService).to receive(:generate_summary).and_return(summary_data)
      end

      it 'returns the overall summary data' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body).to eq(summary_data.deep_stringify_keys)
      end

      it 'calls OverallSummaryService with the correct payroll run and summary data' do
        service_instance = instance_double(OverallSummaryService)
        expect(OverallSummaryService).to receive(:new).with(payroll_run,
                                                            payroll_summary.summary_data).and_return(service_instance)
        expect(service_instance).to receive(:generate_summary).and_return(summary_data)

        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }
      end
    end

    context 'when payroll run is not found' do
      it 'returns not found status' do
        get :show, params: { company_id: company.id, payroll_run_id: 999_999 }

        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body).to eq({ 'error' => 'Payroll run not found' })
      end
    end
  end
end
