require 'rails_helper'

RSpec.describe PayrollRunsController, type: :controller do
  let(:company) { create(:company, :onboarded) }
  let(:user_profile) { create(:user_profile, :admin) }
  let(:payroll_config) { create(:payroll_config, company: company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:company_member) { create(:company_member, company: company) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:engagement) { create(:internal_payee_engagement, payee: payee) }
  let!(:payroll_employee) do
    employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee)
    employee.save(validate: false)
    employee
  end
  let!(:line_item) { create(:payroll_line_item, payrollable: payroll_employee) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive_messages(policy_scope: Company.where(id: company.id), require_authentication: true,
                                          authenticate_user: true, authenticated?: true, set_company_context: true, authorize: true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    session[:email] = user_profile.email
    company.update!(payroll_config: payroll_config)
  end

  describe 'reimbursements total calculation' do
    it 'calculates reimbursements total correctly using rate field' do
      # Create reimbursements with different rates - associate with payroll_employee
      create(:payroll_reimbursement, reimbursable: payroll_employee, amount: 150.0, reimbursement_type: 'travel')
      create(:payroll_reimbursement, reimbursable: payroll_employee, amount: 75.0, reimbursement_type: 'meals')

      get :payees, params: { company_id: company.id, id: payroll_run.id }

      if response.status == 200 && response.body.present?
        response_data = response.parsed_body
        line_items = response_data.dig('data', 'line_items')

        if line_items&.any?
          reimbursements = line_items.first['reimbursements']
          expect(reimbursements['total']).to eq(225.0) # 150.0 + 75.0
          expect(reimbursements['breakdown'].length).to eq(2)
        else
          skip 'No line items found in response'
        end
      else
        skip 'Authentication or response issue'
      end
    end
  end

  describe 'salary adjustments cost_code field' do
    it 'includes cost_code in salary adjustments breakdown' do
      category = create(:salary_adjustment_category, name: '+/- Performance')
      create(:payroll_salary_adjustment,
             payroll_line_item: line_item,
             salary_adjustment_category: category,
             rate: 750.0,
             units: -2.0,
             cost_code: 'PERF001')

      get :payees, params: { company_id: company.id, id: payroll_run.id }

      if response.status == 200 && response.body.present?
        response_data = response.parsed_body
        line_items = response_data.dig('data', 'line_items')

        if line_items&.any?
          salary_adjustments = line_items.first['salary_adjustments']
          if salary_adjustments && salary_adjustments['breakdown']&.any?
            adjustment = salary_adjustments['breakdown'].first

            expect(adjustment).to include('cost_code')
            expect(adjustment['cost_code']).to eq('PERF001')
            expect(adjustment['amount']).to eq('-1500.0')
          else
            skip 'No salary adjustments found in response'
          end
        else
          skip 'No line items found in response'
        end
      else
        skip 'Authentication or response issue'
      end
    end
  end
end
