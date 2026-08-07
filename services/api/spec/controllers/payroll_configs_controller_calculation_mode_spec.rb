require 'rails_helper'

RSpec.describe PayrollConfigsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
  end

  describe 'calculation mode parameter' do
    describe 'POST #create' do
      let(:payroll_config_params) do
        {
          frequency: 'weekly',
          period: 'weekly',
          start_date: Date.current,
          check_start_number: 1001,
          calculation_mode: 'same_week'
        }
      end

      it 'accepts calculation_mode parameter' do
        post :create, params: { company_id: company.id, payroll_config: payroll_config_params }

        expect(response).to have_http_status(:success)
        payroll_config = company.reload.payroll_config
        expect(payroll_config.calculation_mode).to eq('same_week')
      end
    end

    describe 'PATCH #update' do
      let!(:payroll_config) { create(:payroll_config, company: company, calculation_mode: 'in_arrears') }
      let(:update_params) { { calculation_mode: 'same_week' } }

      it 'updates calculation_mode parameter' do
        patch :update, params: { company_id: company.id, payroll_config: update_params }

        expect(response).to have_http_status(:success)
        payroll_config.reload
        expect(payroll_config.calculation_mode).to eq('same_week')
      end
    end
  end
end
