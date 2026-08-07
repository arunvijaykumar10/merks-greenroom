require 'rails_helper'

RSpec.describe PayrollSalaryAdjustmentsController, type: :controller do
  include_context 'payroll controller setup'
  let!(:category) do
    SalaryAdjustmentCategory.find_or_create_by(code: 'PERF') do |c|
      c.name = 'Performance'
      c.category_type = 'performance'
      c.active = true
    end
  end

  describe 'GET #index' do
    let!(:adjustment) do
      PayrollSalaryAdjustment.create!(payroll_line_item: payroll_employee.payroll_line_items.first,
                                      salary_adjustment_category: category, rate: 150, units: 2, cost_code: 'OT')
    end

    it 'returns salary adjustments' do
      get :index,
          params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id }
      expect(response).to have_http_status(:success)
    end
  end

  describe 'POST #create' do
    let(:valid_params) do
      {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        payroll_salary_adjustment: {
          salary_adjustment_category_id: category.id,
          rate: 750,
          units: 1,
          cost_code: 'PERF',
          class_code: 'A'
        }
      }
    end

    it 'creates salary adjustment' do
      post :create, params: valid_params
      expect(response).to have_http_status(:created)
    end

    it 'returns errors when validation fails' do
      invalid_params = valid_params.dup
      invalid_params[:payroll_salary_adjustment][:rate] = nil
      post :create, params: invalid_params
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'PATCH #update' do
    let!(:adjustment) do
      PayrollSalaryAdjustment.create!(payroll_line_item: payroll_employee.payroll_line_items.first,
                                      salary_adjustment_category: category, rate: 100, units: 1)
    end

    it 'updates salary adjustment' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: adjustment.id,
        payroll_salary_adjustment: { rate: 200 }
      }
      expect(response).to have_http_status(:success)
    end

    it 'returns errors when update validation fails' do
      patch :update, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        id: adjustment.id,
        payroll_salary_adjustment: { rate: nil }
      }
      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body).to have_key('errors')
    end
  end

  describe 'DELETE #destroy' do
    let!(:adjustment) do
      PayrollSalaryAdjustment.create!(payroll_line_item: payroll_employee.payroll_line_items.first,
                                      salary_adjustment_category: category, rate: 100, units: 1)
    end

    it 'deletes salary adjustment' do
      delete :destroy,
             params: { company_id: company.id, payroll_run_id: payroll_run.id, payroll_employee_id: payroll_employee.id,
                       id: adjustment.id }

      expect(response).to have_http_status(:no_content)
      expect { adjustment.reload }.to raise_error(ActiveRecord::RecordNotFound)
    end
  end
end
