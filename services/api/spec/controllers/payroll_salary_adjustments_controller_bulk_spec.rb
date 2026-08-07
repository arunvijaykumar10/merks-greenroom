require 'rails_helper'

RSpec.describe PayrollSalaryAdjustmentsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, company: company, profile: user_profile, access_role: admin_role) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:payee) { create(:payee, :employee, payable: create(:company_member, company: company)) }
  let(:payroll_employee) { create(:payroll_employee, payroll_run: payroll_run, payee: payee) }
  let(:payroll_line_item) { payroll_employee.payroll_line_items.first }
  let(:salary_adjustment_category) { create(:salary_adjustment_category) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:verify_authorized)
    company_member
  end

  describe 'POST #bulk' do
    let(:bulk_params) do
      {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee_id: payroll_employee.id,
        create: [
          { salary_adjustment_category_id: salary_adjustment_category.id, rate: 500.0, units: 1.0 },
          { salary_adjustment_category_id: salary_adjustment_category.id, rate: -200.0, units: 1.0 }
        ],
        update: [],
        delete: []
      }
    end

    it 'creates multiple salary adjustments successfully' do
      expect do
        post :bulk, params: bulk_params
      end.to change(PayrollSalaryAdjustment, :count).by(2)

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
      expect(json_response['data']['created'].size).to eq(2)
    end

    context 'with error handling' do
      let(:bulk_params) do
        {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          payroll_employee_id: payroll_employee.id,
          create: [
            { salary_adjustment_category_id: nil, rate: 500.0, units: 1.0 }
          ],
          update: [],
          delete: []
        }
      end

      it 'handles validation errors gracefully' do
        post :bulk, params: bulk_params

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['data']['errors']).not_to be_empty
        expect(json_response['data']['created']).to be_empty
      end
    end
  end
end
