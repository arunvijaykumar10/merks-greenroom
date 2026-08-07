require 'rails_helper'

RSpec.describe PayrollEmployee, type: :model do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:agent_payee) { create(:payee, :contractor) }
  let(:manager_payee) { create(:payee, :contractor) }
  let(:child_trust_payee) { create(:payee, :employee) }

  let(:employee1) do
    employee = build(:payroll_employee, payroll_run: payroll_run, net_pay: 1000.0)
    employee.save(validate: false)
    employee
  end
  let(:employee2) do
    employee = build(:payroll_employee, payroll_run: payroll_run, net_pay: 1500.0)
    employee.save(validate: false)
    employee
  end
  let(:employee3) do
    employee = build(:payroll_employee, payroll_run: payroll_run, net_pay: 2000.0)
    employee.save(validate: false)
    employee
  end

  describe 'third party cleanup on employee deletion' do
    context 'when agent has only one employee' do
      it 'deletes the agent third party when employee is deleted' do
        # Create agent third party
        agent_third_party = build(:payroll_third_party,
                                  payroll_run: payroll_run,
                                  payee: agent_payee,
                                  third_party_type: 'agent',
                                  amount: 100.0)
        agent_third_party.save(validate: false)

        # Create association
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        expect do
          employee1.destroy
        end.to change(PayrollThirdParty, :count).by(-1)

        expect(PayrollThirdParty.find_by(id: agent_third_party.id)).to be_nil
      end
    end

    context 'when manager has only one employee' do
      it 'deletes the manager third party when employee is deleted' do
        # Create manager third party
        manager_third_party = build(:payroll_third_party,
                                    payroll_run: payroll_run,
                                    payee: manager_payee,
                                    third_party_type: 'manager',
                                    amount: 150.0)
        manager_third_party.save(validate: false)

        # Create association
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: manager_third_party,
               association_type: 'manager_commission',
               percentage: 15.0)

        expect do
          employee1.destroy
        end.to change(PayrollThirdParty, :count).by(-1)

        expect(PayrollThirdParty.find_by(id: manager_third_party.id)).to be_nil
      end
    end

    context 'when child trust has only one employee' do
      it 'deletes the child trust third party when employee is deleted' do
        # Create child trust third party
        child_trust_third_party = build(:payroll_third_party,
                                        payroll_run: payroll_run,
                                        payee: child_trust_payee,
                                        third_party_type: 'child_trust',
                                        amount: 200.0)
        child_trust_third_party.save(validate: false)

        # Create association
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: child_trust_third_party,
               association_type: 'child_trust',
               percentage: 20.0)

        expect do
          employee1.destroy
        end.to change(PayrollThirdParty, :count).by(-1)

        expect(PayrollThirdParty.find_by(id: child_trust_third_party.id)).to be_nil
      end
    end

    context 'when agent has multiple employees' do
      it 'recalculates commission and keeps agent when one employee is deleted' do
        # Create agent third party
        agent_third_party = build(:payroll_third_party,
                                  payroll_run: payroll_run,
                                  payee: agent_payee,
                                  third_party_type: 'agent',
                                  amount: 250.0) # Initial amount (10% of 1000 + 10% of 1500)
        agent_third_party.save(validate: false)

        # Create associations for two employees
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee2,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        # Mock the commission service
        allow(AgentManagerCommissionService).to receive(:new).with(agent_third_party).and_return(
          double(recalculate_commission: 150.0) # 10% of 1500 (only employee2 remains)
        )

        expect do
          employee1.destroy
        end.not_to change(PayrollThirdParty, :count)

        # Agent should still exist
        expect(PayrollThirdParty.find_by(id: agent_third_party.id)).to be_present

        # Verify commission service was called
        expect(AgentManagerCommissionService).to have_received(:new).with(agent_third_party)
      end
    end

    context 'when manager has multiple employees' do
      it 'recalculates commission and keeps manager when one employee is deleted' do
        # Create manager third party
        manager_third_party = build(:payroll_third_party,
                                    payroll_run: payroll_run,
                                    payee: manager_payee,
                                    third_party_type: 'manager',
                                    amount: 350.0) # Initial amount (15% of 1000 + 10% of 1500)
        manager_third_party.save(validate: false)

        # Create associations for two employees with different percentages
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: manager_third_party,
               association_type: 'manager_commission',
               percentage: 15.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee2,
               payroll_third_party: manager_third_party,
               association_type: 'manager_commission',
               percentage: 10.0)

        # Mock the commission service
        allow(AgentManagerCommissionService).to receive(:new).with(manager_third_party).and_return(
          double(recalculate_commission: 150.0) # 10% of 1500 (only employee2 remains)
        )

        expect do
          employee1.destroy
        end.not_to change(PayrollThirdParty, :count)

        # Manager should still exist
        expect(PayrollThirdParty.find_by(id: manager_third_party.id)).to be_present

        # Verify commission service was called
        expect(AgentManagerCommissionService).to have_received(:new).with(manager_third_party)
      end
    end

    context 'when agent has three employees and one is deleted' do
      it 'recalculates commission excluding the deleted employee' do
        # Create agent third party
        agent_third_party = build(:payroll_third_party,
                                  payroll_run: payroll_run,
                                  payee: agent_payee,
                                  third_party_type: 'agent',
                                  amount: 450.0) # Initial amount (10% of 1000 + 10% of 1500 + 10% of 2000)
        agent_third_party.save(validate: false)

        # Create associations for three employees
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee2,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee3,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        # Mock the commission service to return commission for remaining two employees
        allow(AgentManagerCommissionService).to receive(:new).with(agent_third_party).and_return(
          double(recalculate_commission: 350.0) # 10% of 1500 + 10% of 2000 (employee2 + employee3)
        )

        expect do
          employee1.destroy
        end.not_to change(PayrollThirdParty, :count)

        # Agent should still exist
        expect(PayrollThirdParty.find_by(id: agent_third_party.id)).to be_present

        # Verify commission service was called
        expect(AgentManagerCommissionService).to have_received(:new).with(agent_third_party)
      end
    end
  end
end
