require 'rails_helper'

RSpec.describe PayrollEmployeesController, type: :controller do
  let(:payee) { create(:payee, :employee, payable: create(:company_member, company: company)) }

  it_behaves_like 'basic controller setup'

  def destroy_employee(employee_id)
    delete :destroy, params: {
      company_id: company.id,
      payroll_run_id: payroll_run.id,
      id: employee_id
    }
  end

  def bulk_delete_employees(employee_ids)
    post :bulk, params: {
      company_id: company.id,
      payroll_run_id: payroll_run.id,
      delete: employee_ids
    }
  end

  describe 'Foreign Key Constraint Handling' do
    it_behaves_like 'foreign key constraint handling', :payroll_employee, :destroy_employee, :bulk_delete_employees

    context 'when deleting employee without foreign key references' do
      let!(:payroll_employee) { create(:payroll_employee, payroll_run: payroll_run, payee: payee) }

      it 'deletes employee normally' do
        expect do
          destroy_employee(payroll_employee.id)
        end.to change(PayrollEmployee, :count).by(-1)

        expect(response).to have_http_status(:no_content)
      end
    end
  end

  describe 'AMC (Agent/Manager/Child Trust) Cleanup' do
    let!(:payroll_employee) { create(:payroll_employee, payroll_run: payroll_run, payee: payee) }
    let!(:agent_payee) { create(:payee, :contractor, payable: create(:company_member, company: company)) }
    let!(:child_trust_payee) do
      create(:payee, :contractor, payable: create(:external_company_member, company: company))
    end
    let!(:agent_third_party) do
      create(:payroll_third_party, payroll_run: payroll_run, payee: agent_payee, third_party_type: 'agent')
    end
    let!(:child_trust_third_party) do
      create(:payroll_third_party, payroll_run: payroll_run, payee: child_trust_payee, third_party_type: 'child_trust')
    end

    # Create the junction table associations
    let!(:agent_association) do
      create(:payroll_employee_third_party_association,
             payroll_employee: payroll_employee,
             payroll_third_party: agent_third_party,
             association_type: 'agent_commission',
             percentage: 10.0)
    end

    let!(:child_trust_association) do
      create(:payroll_employee_third_party_association,
             payroll_employee: payroll_employee,
             payroll_third_party: child_trust_third_party,
             association_type: 'child_trust',
             percentage: 15.0)
    end

    it 'successfully deletes employee with associated third parties' do
      delete :destroy, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        id: payroll_employee.id
      }

      expect(response).to have_http_status(:no_content)
      expect(PayrollEmployee.find_by(id: payroll_employee.id)).to be_nil
    end

    it 'clears third party line item references before deletion' do
      line_item = payroll_employee.payroll_line_item
      agent_third_party.update_column(:payroll_line_item_id, line_item.id)
      child_trust_third_party.update_column(:payroll_line_item_id, line_item.id)

      delete :destroy, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        id: payroll_employee.id
      }

      expect(response).to have_http_status(:no_content)
    end
  end
end
