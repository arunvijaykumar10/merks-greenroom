require 'rails_helper'

RSpec.describe 'Earning Code Agent Fee Calculation' do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company) }
  let(:agent_member) { create(:company_member, company: company) }

  let(:employee_payee) { create(:payee, :employee, payable: company_member) }
  let(:agent_payee) { create(:payee, :employee, payable: agent_member) }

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

  describe 'get_representative_percentage logic' do
    let(:controller) { PayrollThirdPartiesController.new }

    context 'when employee has salary_performance earning code' do
      it 'returns fee_performance_percentage' do
        employee = double('PayrollEmployee', selected_pay_rate: performance_pay_rate)

        percentage = controller.send(:get_representative_percentage, representative, employee)

        expect(percentage).to eq(10.0)
      end
    end

    context 'when employee has salary_rehearsal earning code' do
      it 'returns fee_rehearsal_percentage' do
        employee = double('PayrollEmployee', selected_pay_rate: rehearsal_pay_rate)

        percentage = controller.send(:get_representative_percentage, representative, employee)

        expect(percentage).to eq(5.0)
      end
    end

    context 'when employee has no earning code' do
      it FEE_PERFORMANCE_PERCENTAGE do
        no_earning_code_rate = create(:payee_pay_rate, internal_payee_engagement: engagement, earning_code: nil,
                                                       amount: 2500, period: 'weekly')
        employee = double('PayrollEmployee', selected_pay_rate: no_earning_code_rate)

        percentage = controller.send(:get_representative_percentage, representative, employee)

        expect(percentage).to eq(10.0) # Default to performance
      end
    end

    context 'when employee has unknown earning code' do
      it FEE_PERFORMANCE_PERCENTAGE do
        unknown_earning_code_rate = create(:payee_pay_rate, internal_payee_engagement: engagement,
                                                            earning_code: 'unknown_code', amount: 2500, period: 'weekly')
        employee = double('PayrollEmployee', selected_pay_rate: unknown_earning_code_rate)

        percentage = controller.send(:get_representative_percentage, representative, employee)

        expect(percentage).to eq(10.0) # Default to performance
      end
    end

    context 'when employee has no selected pay rate' do
      it FEE_PERFORMANCE_PERCENTAGE do
        employee = double('PayrollEmployee', selected_pay_rate: nil)

        percentage = controller.send(:get_representative_percentage, representative, employee)

        expect(percentage).to eq(10.0) # Default to performance
      end
    end
  end
end
