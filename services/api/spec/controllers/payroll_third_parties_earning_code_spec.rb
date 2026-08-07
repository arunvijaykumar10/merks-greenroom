require 'rails_helper'

RSpec.describe PayrollThirdPartiesController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payroll_config) { create(:payroll_config, company: company) }
  let(:payroll_run) { create(:payroll_run, company: company, payroll_config: payroll_config) }

  let(:employee_payee) { create(:payee, :complete_employee, payable: company_member) }
  let(:agent_payee) { create(:payee, :complete_employee, payable: create(:company_member, company: company)) }

  let(:engagement) { create(:internal_payee_engagement, payee: employee_payee) }
  let(:performance_pay_rate) do
    create(:payee_pay_rate, internal_payee_engagement: engagement, earning_code: 'salary_performance', amount: 3000,
                            period: 'weekly')
  end
  let(:rehearsal_pay_rate) do
    create(:payee_pay_rate, internal_payee_engagement: engagement, earning_code: 'salary_rehearsal', amount: 2000,
                            period: 'weekly')
  end

  let(:representative) do
    create(:representative,
           internal_payee_engagement: engagement,
           payee: agent_payee,
           representative_type: 'agent',
           fee_performance_percentage: 10.0,
           fee_rehearsal_percentage: 5.0)
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:verify_authorized)
    company_member
    representative
  end

  describe 'earning code-based agent fee calculation' do
    context 'when employee has salary_performance earning code' do
      it 'uses fee_performance_percentage for agent commission' do
        # Create employee with performance pay rate
        employee = create(:payroll_employee,
                          payroll_run: payroll_run,
                          payee: employee_payee,
                          selected_pay_rate: performance_pay_rate,
                          net_pay: 2700.0)

        post :create, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id
        }

        expect(response).to have_http_status(:ok)

        # Check that agent third party was created
        agent_third_party = payroll_run.payroll_third_parties.find_by(third_party_type: 'agent')
        expect(agent_third_party).to be_present

        # Check association uses performance percentage (10%)
        association = agent_third_party.payroll_employee_third_party_associations.first
        expect(association.percentage).to eq(10.0)

        # Check calculated amount based on actual net pay calculation
        actual_net_pay = employee.reload.net_pay || 0
        expected_amount = (actual_net_pay * 0.10).round(2)
        expect(agent_third_party.amount.to_f).to eq(expected_amount)
      end
    end

    context 'when employee has salary_rehearsal earning code' do
      it 'uses fee_rehearsal_percentage for agent commission' do
        # Create employee with rehearsal pay rate
        employee = create(:payroll_employee,
                          payroll_run: payroll_run,
                          payee: employee_payee,
                          selected_pay_rate: rehearsal_pay_rate,
                          net_pay: 1800.0)

        post :create, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id
        }

        expect(response).to have_http_status(:ok)

        # Check that agent third party was created
        agent_third_party = payroll_run.payroll_third_parties.find_by(third_party_type: 'agent')
        expect(agent_third_party).to be_present

        # Check association uses rehearsal percentage (5%)
        association = agent_third_party.payroll_employee_third_party_associations.first
        expect(association.percentage).to eq(5.0)

        # Check calculated amount based on actual net pay calculation
        actual_net_pay = employee.reload.net_pay || 0
        expected_amount = (actual_net_pay * 0.05).round(2)
        expect(agent_third_party.amount.to_f).to eq(expected_amount)
      end
    end

    context 'when employee has no earning code' do
      it 'defaults to fee_performance_percentage' do
        # Create pay rate without earning code
        default_pay_rate = create(:payee_pay_rate, internal_payee_engagement: engagement, earning_code: nil,
                                                   amount: 2500, period: 'weekly')

        create(:payroll_employee,
               payroll_run: payroll_run,
               payee: employee_payee,
               selected_pay_rate: default_pay_rate,
               net_pay: 2250.0)

        post :create, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id
        }

        expect(response).to have_http_status(:ok)

        # Check association defaults to performance percentage (10%)
        agent_third_party = payroll_run.payroll_third_parties.find_by(third_party_type: 'agent')
        association = agent_third_party.payroll_employee_third_party_associations.first
        expect(association.percentage).to eq(10.0)
      end
    end
  end

  describe 'percentage updates when pay rate changes' do
    it 'updates association percentage when earning code changes' do
      # Start with performance pay rate
      employee = create(:payroll_employee,
                        payroll_run: payroll_run,
                        payee: employee_payee,
                        selected_pay_rate: performance_pay_rate,
                        net_pay: 2700.0)

      # Create initial third party
      post :create, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id
      }

      agent_third_party = payroll_run.payroll_third_parties.find_by(third_party_type: 'agent')
      association = agent_third_party.payroll_employee_third_party_associations.first
      expect(association.percentage).to eq(10.0) # Performance percentage

      # Change to rehearsal pay rate
      employee.update!(selected_pay_rate: rehearsal_pay_rate, net_pay: 1800.0)

      # Trigger recalculation
      get :index, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id
      }

      # Check percentage was updated to rehearsal rate
      association.reload
      expect(association.percentage).to eq(5.0) # Rehearsal percentage

      # Check amount was recalculated based on actual net pay
      agent_third_party.reload
      actual_net_pay = employee.reload.net_pay || 0
      expected_amount = (actual_net_pay * 0.05).round(2)
      expect(agent_third_party.amount.to_f).to eq(expected_amount)
    end
  end
end
