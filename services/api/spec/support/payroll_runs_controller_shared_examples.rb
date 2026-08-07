require 'rails_helper'

RSpec.shared_context 'payroll runs controller setup' do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company) }
  let(:payroll_config) { create(:payroll_config, company: company, frequency: 'weekly') }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)

    session[:user_profile_id] = user_profile.id
    session[:current_company_id] = company.id

    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)

    allow(controller).to receive(:policy_scope) do |scope|
      if scope == Company
        Company.where(id: company.id)
      else
        scope
      end
    end
  end
end

RSpec.shared_context 'valid payroll run params' do
  let(:valid_params) do
    {
      company_id: company.id,
      payroll_run: {
        period_start: '2025-01-01',
        period_end: '2025-01-07',
        run_date: '2025-01-08'
      }
    }
  end
end

RSpec.shared_context 'payee with engagement setup' do
  let!(:company_member) { create(:company_member, company: company) }
  let!(:payee) { create(:payee, payable: company_member, payee_type: 'employee', i9_data: {}) }
  let!(:engagement) { create(:internal_payee_engagement, payee: payee) }
  let!(:pay_rate) { create(:payee_pay_rate, internal_payee_engagement: engagement, amount: 25.0, period: 'hourly') }
end
