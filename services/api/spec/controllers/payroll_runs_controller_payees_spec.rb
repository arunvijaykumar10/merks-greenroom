require 'rails_helper'

RSpec.describe PayrollRunsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company) }
  let!(:payroll_config) { create(:payroll_config, company: company) }
  let!(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let!(:salary_adjustment_category) do
    SalaryAdjustmentCategory.find_or_create_by(code: 'PERF') do |c|
      c.name = '+/- Performance'
      c.category_type = 'performance'
      c.active = true
    end
  end

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
  end

  describe 'GET #payees' do
    let!(:payee1) { create(:payee) }
    let!(:payee2) { create(:payee) }
    let!(:engagement1) { create(:internal_payee_engagement, payee: payee1) }
    let!(:engagement2) { create(:internal_payee_engagement, payee: payee2) }
    let!(:pay_rate1) { create(:payee_pay_rate, internal_payee_engagement: engagement1, amount: 1000, period: 'weekly') }
    let!(:adjustment1) do
      create(:payee_adjustment, internal_payee_engagement: engagement1, amount: 100, adjustment_type: 'bonus')
    end

    it 'returns payees eligible for payroll' do
      # Create payroll employees which will create line items automatically
      create(:payroll_employee, payroll_run: payroll_run, payee: payee1, base_rate: 1000.0)
      create(:payroll_employee, payroll_run: payroll_run, payee: payee2, base_rate: 500.0)

      get :payees, params: { company_id: company.id, id: payroll_run.id }

      expect(response).to have_http_status(:success)
      json_response = response.parsed_body

      expect(json_response['status']).to eq('success')
      expect(json_response['data']['line_items'].length).to eq(2)

      line_item_data = json_response['data']['line_items'].find { |item| item['payee_id'] == payee1.id }
      expect(line_item_data).not_to be_nil
      expect(line_item_data['pay_breakdown']['pay_rate']).to eq(1000.0)
    end

    it 'includes salary adjustment categories' do
      get :payees, params: { company_id: company.id, id: payroll_run.id }

      json_response = response.parsed_body
      categories = json_response['data']['salary_adjustment_categories']

      expect(categories).to include(
        hash_including('name' => '+/- Performance')
      )
    end

    it 'calculates system fees' do
      # Create payroll employees with gross_base values
      create(:payroll_employee, payroll_run: payroll_run, payee: payee1, base_rate: 1000.0, gross_base: 1000.0)
      create(:payroll_employee, payroll_run: payroll_run, payee: payee2, base_rate: 500.0, gross_base: 500.0)

      get :payees, params: { company_id: company.id, id: payroll_run.id }

      json_response = response.parsed_body
      fees = json_response['data']['system_fees']

      expect(fees['super_admin_fee'].to_f).to eq(45.0) # 3% of $1500 total gross
      expect(fees['postage_fee'].to_f).to eq(1.1) # 2 line items × $0.55
      expect(fees['total_fees'].to_f).to eq(46.1)
    end

    context 'when unauthorized' do
      let(:employee_role) { create(:access_role, :employee) }
      let(:employee_user) { create(:user_profile) }

      before do
        allow(Current).to receive(:user_profile).and_return(employee_user)
        create(:company_member, profile: employee_user, company: company, access_role: employee_role)
        allow(controller).to receive(:verify_policy_scoped)
        allow(controller).to receive(:policy_scope).with(Company).and_return(Company.where(id: company.id))
        allow(controller).to receive(:authorize).with(payroll_run).and_raise(Pundit::NotAuthorizedError)
      end

      it 'denies access' do
        get :payees, params: { company_id: company.id, id: payroll_run.id }
        expect(response).to have_http_status(:forbidden)
      end
    end
  end
end
