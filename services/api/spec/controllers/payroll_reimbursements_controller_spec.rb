require 'rails_helper'

RSpec.describe PayrollReimbursementsController, type: :controller do
  let(:user) { create(:user_profile) }
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:payroll_employee) do
    employee = build(:payroll_employee, payroll_run: payroll_run)
    employee.save(validate: false)
    employee
  end
  let(:payroll_line_item) { payroll_employee.payroll_line_items.first }
  let(:payroll_reimbursement) do
    create(:payroll_reimbursement, payroll_line_item: payroll_line_item, reimbursable: payroll_employee)
  end

  before do
    allow(controller).to receive(:require_authentication)
    allow(Current).to receive_messages(user_profile: user, company: company)
    allow(controller).to receive(:authorize).and_return(true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    allow_any_instance_of(PayrollEmployee).to receive(:recalculate!)

    # Mock user as admin for policy checks
    allow(user).to receive_messages(admin?: true, present?: true)

    # Mock payroll run as editable
    allow(payroll_run).to receive(:draft?).and_return(true)

    # Set up policy scope for company access
    allow(controller).to receive(:policy_scope) do |scope|
      if scope == Company
        Company.where(id: company.id)
      else
        scope
      end
    end
  end

  describe 'GET #index' do
    it 'returns payroll reimbursements for the employee' do
      payroll_reimbursement
      get :index,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'GET #show' do
    it 'returns the payroll reimbursement' do
      get :show,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                    id: payroll_reimbursement.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'POST #create' do
    let(:valid_params) do
      {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        payroll_reimbursement: {
          reimbursement_type: 'travel_expense',
          amount: 100.00,
          description: 'Test reimbursement'
        }
      }
    end

    it 'creates a new payroll reimbursement' do
      expect do
        post :create, params: valid_params
      end.to change(PayrollReimbursement, :count).by(1)
      expect(response).to have_http_status(:created)
    end

    it 'returns errors when validation fails' do
      invalid_params = valid_params.dup
      invalid_params[:payroll_reimbursement][:amount] = nil
      post :create, params: invalid_params
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end

    it 'handles invalid payroll employee ID' do
      invalid_params = valid_params.dup
      invalid_params[:payroll_employee_id] = 'invalid'
      post :create, params: invalid_params
      expect(response).to have_http_status(:bad_request)
    end
  end

  describe 'PATCH #update' do
    it 'updates the payroll reimbursement' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: payroll_reimbursement.id,
        payroll_reimbursement: { amount: 125.00 }
      }
      expect(response).to have_http_status(:ok)
      expect(payroll_reimbursement.reload.amount).to eq(125.00)
    end

    it 'returns errors when update validation fails' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: payroll_reimbursement.id,
        payroll_reimbursement: { amount: nil }
      }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'DELETE #destroy' do
    it 'deletes the payroll reimbursement' do
      delete :destroy,
             params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                       id: payroll_reimbursement.id }
      expect(response).to have_http_status(:no_content)
      expect { payroll_reimbursement.reload }.to raise_error(ActiveRecord::RecordNotFound)
    end
  end
end
