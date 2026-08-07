require 'rails_helper'

RSpec.describe PayrollRunsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:payroll_run) do
    # Create eligible payee first to satisfy validation
    create(:payee, :complete_employee, payable: create(:company_member, company: company))
    create(:payroll_run, company: company, status: 'draft')
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
    allow(controller).to receive_messages(authorize: true, verify_authorized: true)
  end

  describe 'Status Workflow Transitions' do
    describe 'PATCH #submit_for_approval' do
      context 'when payroll is in draft status' do
        it 'transitions to pending status' do
          patch :submit_for_approval, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:ok)
          expect(payroll_run.reload.status).to eq('pending')
          json_response = response.parsed_body
          expect(json_response['status']).to eq('success')
          expect(json_response['message']).to eq('Payroll submitted for approval')
        end
      end

      context 'when payroll is not in draft status' do
        let(:payroll_run) do
          create(:payee, :complete_employee, payable: create(:company_member, company: company))
          create(:payroll_run, company: company, status: 'pending')
        end

        it 'returns error for invalid transition' do
          patch :submit_for_approval, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:unprocessable_content)
          json_response = response.parsed_body
          expect(json_response['status']).to eq('error')
          expect(json_response['message']).to include('Cannot submit payroll run from pending status')
        end
      end
    end

    describe 'PATCH #start_processing' do
      context 'when payroll is in pending status' do
        let(:payroll_run) do
          create(:payee, :complete_employee, payable: create(:company_member, company: company))
          create(:payroll_run, company: company, status: 'pending')
        end

        it 'transitions to processing status' do
          patch :start_processing, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:ok)
          expect(payroll_run.reload.status).to eq('processing')
          json_response = response.parsed_body
          expect(json_response['status']).to eq('success')
          expect(json_response['message']).to eq('Payroll processing started')
        end
      end

      context 'when payroll is not in pending status' do
        it 'returns error for invalid transition' do
          patch :start_processing, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:unprocessable_content)
          json_response = response.parsed_body
          expect(json_response['status']).to eq('error')
          expect(json_response['message']).to include('Cannot start processing payroll run from draft status')
        end
      end
    end

    describe 'PATCH #mark_as_paid' do
      context 'when payroll is in processing status' do
        let(:payroll_run) do
          create(:payee, :complete_employee, payable: create(:company_member, company: company))
          create(:payroll_run, company: company, status: 'processing')
        end

        it 'transitions to paid status' do
          patch :mark_as_paid, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:ok)
          expect(payroll_run.reload.status).to eq('paid')
          json_response = response.parsed_body
          expect(json_response['status']).to eq('success')
          expect(json_response['message']).to eq('Payroll marked as paid')
        end
      end

      context 'when payroll is not in processing status' do
        it TRANSITION_ERROR do
          patch :mark_as_paid, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:unprocessable_content)
          json_response = response.parsed_body
          expect(json_response['status']).to eq('error')
          expect(json_response['message']).to include('Cannot mark payroll run as paid from draft status')
        end
      end
    end

    describe 'PATCH #mark_as_partially_paid' do
      context 'when payroll is in processing status' do
        let(:payroll_run) do
          create(:payee, :complete_employee, payable: create(:company_member, company: company))
          create(:payroll_run, company: company, status: 'processing')
        end

        it 'transitions to partially_paid status' do
          patch :mark_as_partially_paid, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:ok)
          expect(payroll_run.reload.status).to eq('partially_paid')
          json_response = response.parsed_body
          expect(json_response['status']).to eq('success')
          expect(json_response['message']).to eq('Payroll marked as partially paid')
        end
      end

      context 'when payroll is not in processing status' do
        it TRANSITION_ERROR do
          patch :mark_as_partially_paid, params: { company_id: company.id, id: payroll_run.id }

          expect(response).to have_http_status(:unprocessable_content)
          json_response = response.parsed_body
          expect(json_response['status']).to eq('error')
          expect(json_response['message']).to include('Cannot mark payroll run as partially paid from draft status')
        end
      end
    end
  end

  describe 'Complete Workflow' do
    it 'follows the correct status progression' do
      # Start with draft
      expect(payroll_run.status).to eq('draft')

      # Draft -> Pending
      patch :submit_for_approval, params: { company_id: company.id, id: payroll_run.id }
      expect(payroll_run.reload.status).to eq('pending')

      # Pending -> Processing
      patch :start_processing, params: { company_id: company.id, id: payroll_run.id }
      expect(payroll_run.reload.status).to eq('processing')

      # Processing -> Paid
      patch :mark_as_paid, params: { company_id: company.id, id: payroll_run.id }
      expect(payroll_run.reload.status).to eq('paid')
    end

    it 'follows the correct status progression to partially paid' do
      # Start with draft
      expect(payroll_run.status).to eq('draft')

      # Draft -> Pending
      patch :submit_for_approval, params: { company_id: company.id, id: payroll_run.id }
      expect(payroll_run.reload.status).to eq('pending')

      # Pending -> Processing
      patch :start_processing, params: { company_id: company.id, id: payroll_run.id }
      expect(payroll_run.reload.status).to eq('processing')

      # Processing -> Partially Paid
      patch :mark_as_partially_paid, params: { company_id: company.id, id: payroll_run.id }
      expect(payroll_run.reload.status).to eq('partially_paid')
    end
  end
end
