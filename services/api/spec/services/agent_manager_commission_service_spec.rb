require 'rails_helper'

RSpec.describe AgentManagerCommissionService, type: :service do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:agent_payee) { create(:payee, :contractor) }

  let(:employee1) do
    employee = build(:payroll_employee, payroll_run: payroll_run)
    employee.save(validate: false)
    employee.update_column(:net_pay, 1000.0)
    employee
  end
  let(:employee2) do
    employee = build(:payroll_employee, payroll_run: payroll_run)
    employee.save(validate: false)
    employee.update_column(:net_pay, 1500.0)
    employee
  end
  let(:employee3) do
    employee = build(:payroll_employee, payroll_run: payroll_run)
    employee.save(validate: false)
    employee.update_column(:net_pay, 2000.0)
    employee
  end

  let(:agent_third_party) do
    third_party = build(:payroll_third_party,
                        payroll_run: payroll_run,
                        payee: agent_payee,
                        third_party_type: 'agent',
                        amount: 0.0)
    third_party.save(validate: false)
    third_party
  end

  describe '#recalculate_commission' do
    context 'with single employee association' do
      it 'calculates commission for one employee' do
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        service = described_class.new(agent_third_party)
        result = service.recalculate_commission

        expect(result).to eq(100.0) # 10% of 1000
        expect(agent_third_party.reload.amount).to eq(100.0)
      end
    end

    context 'with multiple employee associations' do
      it 'calculates total commission for all employees' do
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee2,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 15.0)

        service = described_class.new(agent_third_party)
        result = service.recalculate_commission

        # 100 + 225 = 325
        expect(result).to eq(325.0)
        expect(agent_third_party.reload.amount).to eq(325.0)
      end
    end

    context 'with three employee associations' do
      it 'calculates commission for all three employees' do
        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee2,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 12.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee3,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 8.0)

        service = described_class.new(agent_third_party)
        result = service.recalculate_commission

        # 100 + 180 + 160 = 440
        expect(result).to eq(440.0)
        expect(agent_third_party.reload.amount).to eq(440.0)
      end
    end

    context 'with zero net pay employee' do
      it 'handles zero net pay correctly' do
        employee_zero_pay = build(:payroll_employee, payroll_run: payroll_run)
        employee_zero_pay.save(validate: false)
        employee_zero_pay.update_column(:net_pay, 0.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee_zero_pay,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee1,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        service = described_class.new(agent_third_party)
        result = service.recalculate_commission

        expect(result).to eq(100.0) # Only 10% of 1000 (zero pay employee contributes 0)
        expect(agent_third_party.reload.amount).to eq(100.0)
      end
    end

    context 'with nil net pay employee' do
      it 'handles nil net pay as zero' do
        employee_nil_pay = build(:payroll_employee, payroll_run: payroll_run)
        employee_nil_pay.save(validate: false)
        employee_nil_pay.update_column(:net_pay, nil)

        create(:payroll_employee_third_party_association,
               payroll_employee: employee_nil_pay,
               payroll_third_party: agent_third_party,
               association_type: 'agent_commission',
               percentage: 10.0)

        service = described_class.new(agent_third_party)
        result = service.recalculate_commission

        expect(result).to eq(0.0) # 10% of 0 (nil treated as 0)
        # Use update_column to bypass validation for zero amount
        agent_third_party.reload
        expect(agent_third_party.amount).to eq(0.0)
      end
    end

    context 'with no associations' do
      it 'returns zero commission' do
        service = described_class.new(agent_third_party)
        result = service.recalculate_commission

        expect(result).to eq(0.0)
        # Use update_column to bypass validation for zero amount
        agent_third_party.reload
        expect(agent_third_party.amount).to eq(0.0)
      end
    end

    context 'with association but no percentage' do
      it 'skips associations without percentage' do
        association = create(:payroll_employee_third_party_association,
                             payroll_employee: employee1,
                             payroll_third_party: agent_third_party,
                             association_type: 'agent_commission',
                             percentage: 10.0) # Create with valid percentage first

        # Then set to nil to test the skip logic
        association.update_column(:percentage, nil)

        service = described_class.new(agent_third_party)
        result = service.recalculate_commission

        expect(result).to eq(0.0)
        # Use update_column to bypass validation for zero amount
        agent_third_party.reload
        expect(agent_third_party.amount).to eq(0.0)
      end
    end
  end
end
