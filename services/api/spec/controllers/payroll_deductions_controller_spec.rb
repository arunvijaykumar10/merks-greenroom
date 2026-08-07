require 'rails_helper'

RSpec.describe PayrollDeductionsController, type: :controller do
  include_context 'payroll controller setup'

  describe 'GET #index' do
    let!(:deduction) do
      PayrollDeduction.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               deduction_category: 'pre_tax', deduction_type: '401k', rate: 0.05)
    end

    it 'returns payroll deductions' do
      get :index,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id }
      expect(response).to have_http_status(:success)
    end
  end

  describe 'GET #show' do
    let!(:deduction) do
      PayrollDeduction.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               deduction_category: 'pre_tax', deduction_type: '401k', rate: 0.05)
    end

    it 'returns the payroll deduction' do
      get :show,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                    id: deduction.id }
      expect(response).to have_http_status(:success)
    end
  end

  describe 'POST #create' do
    let(:valid_params) do
      {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        payroll_deduction: {
          deduction_category: 'pre_tax',
          deduction_type: '401k',
          rate: 0.06,
          code: '401K',
          class_code: 'A'
        }
      }
    end

    it 'creates payroll deduction' do
      post :create, params: valid_params
      expect(response).to have_http_status(:created)
    end

    it 'returns errors when validation fails' do
      invalid_params = valid_params.dup
      invalid_params[:payroll_deduction][:rate] = nil
      post :create, params: invalid_params
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'PATCH #update' do
    let!(:deduction) do
      PayrollDeduction.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               deduction_category: 'pre_tax', deduction_type: '401k', rate: 0.05)
    end

    it 'updates payroll deduction' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: deduction.id,
        payroll_deduction: { rate: 0.08 }
      }
      expect(response).to have_http_status(:success)
    end

    it 'returns errors when update validation fails' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: deduction.id,
        payroll_deduction: { rate: nil }
      }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'DELETE #destroy' do
    let!(:deduction) do
      PayrollDeduction.create!(payroll_line_item: payroll_line_item, payroll_employee: payroll_employee,
                               deduction_category: 'pre_tax', deduction_type: '401k', rate: 0.05)
    end

    it 'deletes payroll deduction' do
      delete :destroy,
             params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                       id: deduction.id }

      expect(response).to have_http_status(:no_content)
      expect { deduction.reload }.to raise_error(ActiveRecord::RecordNotFound)
    end
  end
end
