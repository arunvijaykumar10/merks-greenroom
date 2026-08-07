require 'rails_helper'

RSpec.describe PayrollIncrementsController, type: :controller do
  include_context 'payroll controller setup'

  describe 'GET #index' do
    let!(:increment) do
      PayrollIncrement.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               increment_type: 'bonus', rate: 100.00, units: 1)
    end

    it 'returns payroll increments' do
      get :index,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id }
      expect(response).to have_http_status(:success)
    end
  end

  describe 'GET #show' do
    let!(:increment) do
      PayrollIncrement.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               increment_type: 'bonus', rate: 100.00, units: 1)
    end

    it 'returns the payroll increment' do
      get :show,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                    id: increment.id }
      expect(response).to have_http_status(:success)
    end
  end

  describe 'POST #create' do
    let(:valid_params) do
      {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        payroll_increment: {
          increment_type: 'overtime',
          description: 'Weekend overtime',
          rate: 25.00,
          units: 8.0
        }
      }
    end

    it 'creates payroll increment' do
      post :create, params: valid_params
      expect(response).to have_http_status(:created)
    end

    it 'returns errors when validation fails' do
      invalid_params = valid_params.dup
      invalid_params[:payroll_increment][:increment_type] = nil
      post :create, params: invalid_params
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'PATCH #update' do
    let!(:increment) do
      PayrollIncrement.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               increment_type: 'bonus', rate: 100.00, units: 1)
    end

    it 'updates payroll increment' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: increment.id,
        payroll_increment: { rate: 150.00 }
      }
      expect(response).to have_http_status(:success)
    end

    it 'returns errors when update validation fails' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: increment.id,
        payroll_increment: { increment_type: nil }
      }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'DELETE #destroy' do
    let!(:increment) do
      PayrollIncrement.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               increment_type: 'bonus', rate: 100.00, units: 1)
    end

    it 'deletes payroll increment' do
      delete :destroy,
             params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                       id: increment.id }
      expect(response).to have_http_status(:no_content)
      expect { increment.reload }.to raise_error(ActiveRecord::RecordNotFound)
    end
  end
end
