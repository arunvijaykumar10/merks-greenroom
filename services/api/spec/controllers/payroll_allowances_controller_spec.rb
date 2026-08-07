require 'rails_helper'

RSpec.describe PayrollAllowancesController, type: :controller do
  let(:user) { create(:user_profile) }
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:payee) { create(:payee, :employee) }
  let(:payroll_employee) do
    employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee)
    employee.save(validate: false)
    employee
  end
  let(:payroll_line_item) { payroll_employee.payroll_line_items.first }
  let(:payroll_allowance) do
    create(:payroll_allowance, payroll_line_item: payroll_line_item, payroll_employee: payroll_employee)
  end

  before do
    allow(controller).to receive(:require_authentication)
    allow(Current).to receive_messages(user_profile: user, company: company)
    allow(controller).to receive_messages(policy_scope: Company.where(id: company.id), authorize: true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    allow_any_instance_of(PayrollEmployee).to receive(:recalculate!)
  end

  describe 'GET #index' do
    it 'returns payroll allowances for the line item' do
      payroll_allowance
      get :index,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id }
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body.size).to eq(1)
    end
  end

  describe 'GET #show' do
    it 'returns the payroll allowance' do
      get :show,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                    id: payroll_allowance.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'POST #create' do
    let(:valid_params) do
      {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        payroll_allowance: {
          allowance_type: 'meal_allowance',
          amount: 50.00,
          description: 'Test allowance',
          cost_code: '2011',
          class_code: '2000'
        }
      }
    end

    it 'creates a new payroll allowance' do
      expect do
        post :create, params: valid_params
      end.to change(PayrollAllowance, :count).by(1)
      expect(response).to have_http_status(:created)
    end

    it 'returns errors when validation fails' do
      invalid_params = valid_params.dup
      invalid_params[:payroll_allowance][:amount] = nil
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
    it 'updates the payroll allowance' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: payroll_allowance.id,
        payroll_allowance: { amount: 75.00 }
      }
      expect(response).to have_http_status(:ok)
      expect(payroll_allowance.reload.amount).to eq(75.00)
    end

    it 'returns errors when update validation fails' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: payroll_allowance.id,
        payroll_allowance: { amount: nil }
      }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end

    it 'handles invalid allowance ID' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: 'invalid',
        payroll_allowance: { amount: 75.00 }
      }
      expect(response).to have_http_status(:bad_request)
    end
  end

  describe 'DELETE #destroy' do
    it 'deletes the payroll allowance' do
      delete :destroy,
             params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                       id: payroll_allowance.id }
      expect(response).to have_http_status(:no_content)
      expect { payroll_allowance.reload }.to raise_error(ActiveRecord::RecordNotFound)
    end
  end
end
