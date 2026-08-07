require 'rails_helper'

RSpec.describe PayrollEmployee, type: :model do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:payee1) { create(:payee, :employee, payable: create(:company_member, company: company)) }
  let(:payee2) { create(:payee, :employee, payable: create(:company_member, company: company)) }
  let(:agent_payee) { create(:payee, :employee, payable: create(:company_member, company: company)) }

  describe 'cleanup_related_third_parties callback' do
    context 'when employee with agent is deleted' do
      let!(:engagement1) { create(:internal_payee_engagement, payee: payee1) }
      let!(:engagement2) { create(:internal_payee_engagement, payee: payee2) }

      let!(:representative1) do
        create(:representative, internal_payee_engagement: engagement1, payee: agent_payee,
                                representative_type: 'agent')
      end
      let!(:representative2) do
        create(:representative, internal_payee_engagement: engagement2, payee: agent_payee,
                                representative_type: 'agent')
      end

      let!(:employee1) do
        employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee1)
        employee.save(validate: false)
        employee
      end
      let!(:employee2) do
        employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee2)
        employee.save(validate: false)
        employee
      end
      let!(:agent_third_party) do
        third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: agent_payee,
                                                  third_party_type: 'agent')
        third_party.save(validate: false)
        third_party
      end

      # Create junction table associations
      let!(:association1) do
        create(:payroll_employee_third_party_association, payroll_employee: employee1, payroll_third_party: agent_third_party,
                                                          association_type: 'agent_commission', percentage: 10.0)
      end
      let!(:association2) do
        create(:payroll_employee_third_party_association, payroll_employee: employee2, payroll_third_party: agent_third_party,
                                                          association_type: 'agent_commission', percentage: 10.0)
      end

      it 'keeps agent third party when agent has other employees in payroll' do
        # Clear foreign key references first to avoid constraint violations
        employee1.update_column(:payroll_line_item_id, nil) if employee1.payroll_line_item_id
        agent_third_party.update_column(:payroll_line_item_id, nil) if agent_third_party.payroll_line_item_id
        expect { employee1.destroy }.not_to(change(PayrollThirdParty, :count))
        expect(agent_third_party.reload).to be_present
      end

      it 'removes agent third party when agent has no other employees in payroll' do
        # Clear foreign key references first to avoid constraint violations
        employee2.update_column(:payroll_line_item_id, nil) if employee2.payroll_line_item_id
        agent_third_party.update_column(:payroll_line_item_id, nil) if agent_third_party.payroll_line_item_id
        employee2.destroy
        employee1.update_column(:payroll_line_item_id, nil) if employee1.payroll_line_item_id
        expect { employee1.destroy }.to change(PayrollThirdParty, :count).by(-1)
        expect(PayrollThirdParty.find_by(id: agent_third_party.id)).to be_nil
      end
    end

    context 'when employee with manager is deleted' do
      let!(:engagement) { create(:internal_payee_engagement, payee: payee1) }
      let!(:representative) do
        create(:representative, internal_payee_engagement: engagement, payee: agent_payee,
                                representative_type: 'manager')
      end

      let!(:employee) do
        employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee1)
        employee.save(validate: false)
        employee
      end
      let!(:manager_third_party) do
        third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: agent_payee,
                                                  third_party_type: 'manager')
        third_party.save(validate: false)
        third_party
      end

      # Create junction table association
      let!(:association) do
        create(:payroll_employee_third_party_association, payroll_employee: employee,
                                                          payroll_third_party: manager_third_party, association_type: 'manager_commission', percentage: 5.0)
      end

      it 'removes manager third party when manager has no other employees in payroll' do
        # Clear foreign key references first to avoid constraint violations
        employee.update_column(:payroll_line_item_id, nil) if employee.payroll_line_item_id
        manager_third_party.update_column(:payroll_line_item_id, nil) if manager_third_party.payroll_line_item_id
        expect { employee.destroy }.to change(PayrollThirdParty, :count).by(-1)
        expect(PayrollThirdParty.find_by(id: manager_third_party.id)).to be_nil
      end
    end

    context 'when employee with child trust is deleted' do
      let!(:engagement) { create(:internal_payee_engagement, payee: payee1) }
      let!(:child_trust_config) { create(:payee_child_trust_config, internal_payee_engagement: engagement) }

      let!(:employee) do
        employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee1)
        employee.save(validate: false)
        employee
      end
      let!(:child_trust_third_party) do
        third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: payee1,
                                                  third_party_type: 'child_trust')
        third_party.save(validate: false)
        third_party
      end

      # Create junction table association
      let!(:association) do
        create(:payroll_employee_third_party_association, payroll_employee: employee,
                                                          payroll_third_party: child_trust_third_party, association_type: 'child_trust', percentage: 15.0)
      end

      it 'removes child trust third party when employee is deleted' do
        # Clear foreign key references first to avoid constraint violations
        employee.update_column(:payroll_line_item_id, nil) if employee.payroll_line_item_id
        if child_trust_third_party.payroll_line_item_id
          child_trust_third_party.update_column(:payroll_line_item_id,
                                                nil)
        end
        expect { employee.destroy }.to change(PayrollThirdParty, :count).by(-1)
        expect(PayrollThirdParty.find_by(id: child_trust_third_party.id)).to be_nil
      end
    end

    context 'when employee without representatives or child trust is deleted' do
      let!(:engagement) { create(:internal_payee_engagement, payee: payee1) }
      let!(:employee) do
        employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee1)
        employee.save(validate: false)
        employee
      end

      it 'does not affect any third parties' do
        # Clear foreign key reference first to avoid constraint violation
        employee.update_column(:payroll_line_item_id, nil) if employee.payroll_line_item_id
        expect { employee.destroy }.not_to(change(PayrollThirdParty, :count))
      end
    end
  end
end
