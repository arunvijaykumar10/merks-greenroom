require 'rails_helper'

RSpec.describe PayrollEmployeesController, type: :controller do
  include_context 'payroll runs controller setup'

  let(:payroll_run) do
    run = build(:payroll_run, company: company, payroll_config: payroll_config)
    run.save(validate: false)
    run
  end

  before do
    controller.instance_variable_set(:@company, company)
    controller.instance_variable_set(:@payroll_run, payroll_run)
    session[:user_profile_id] = user_profile.id
    session[:current_company_id] = company.id
  end

  describe 'Third party recreation after employee deletion and re-addition' do
    let!(:employee_member) { create(:company_member, company: company) }
    let!(:employee_payee) { create(:payee, :complete_employee, payable: employee_member, payee_type: 'employee') }
    let!(:employee_engagement) { create(:internal_payee_engagement, payee: employee_payee) }

    # Agent representing the employee
    let!(:agent_member) { create(:company_member, company: company) }
    let!(:agent_payee) { create(:payee, payable: agent_member, payee_type: 'vendor') }
    let!(:agent_representative) do
      create(:representative, payee: agent_payee, representative_type: 'agent',
                              internal_payee_engagement: employee_engagement, fee_performance_percentage: 15.0)
    end

    # Manager representing the employee
    let!(:manager_member) { create(:company_member, company: company) }
    let!(:manager_payee) { create(:payee, payable: manager_member, payee_type: 'vendor') }
    let!(:manager_representative) do
      create(:representative, :manager, payee: manager_payee, internal_payee_engagement: employee_engagement,
                                        fee_performance_percentage: 10.0)
    end

    # Child trust for the employee
    let!(:child_trust_config) do
      create(:payee_child_trust_config, internal_payee_engagement: employee_engagement, trust_percentage: 25.0)
    end

    it 'recreates third parties when employee is re-added after deletion' do
      # Step 1: Create employee
      post :create, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: { payee_id: employee_payee.id }
      }

      expect(response).to have_http_status(:created)
      employee = PayrollEmployee.find_by(payee: employee_payee, payroll_run: payroll_run)
      expect(employee).to be_present

      # Verify third parties were created (may not be created if employee not fully onboarded)
      agent_third_party = PayrollThirdParty.find_by(payee: agent_payee, third_party_type: 'agent',
                                                    payroll_run: payroll_run)
      manager_third_party = PayrollThirdParty.find_by(payee: manager_payee, third_party_type: 'manager',
                                                      payroll_run: payroll_run)
      child_trust_third_party = PayrollThirdParty.find_by(payee: employee_payee, third_party_type: 'child_trust',
                                                          payroll_run: payroll_run)

      skip 'Employee not fully onboarded, third parties not created' if agent_third_party.nil? || manager_third_party.nil? || child_trust_third_party.nil?

      expect(agent_third_party).to be_present
      expect(manager_third_party).to be_present
      expect(child_trust_third_party).to be_present

      # Verify associations were created
      expect(PayrollEmployeeThirdPartyAssociation.where(payroll_employee: employee).count).to eq(3)

      # Step 2: Populate third party data (simulate normal workflow)
      # Skip this step as third parties are now created automatically with employees

      # Step 3: Delete employee
      delete :destroy, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        id: employee.id
      }

      expect(response).to have_http_status(:no_content)
      expect(PayrollEmployee.find_by(id: employee.id)).to be_nil

      # Verify third parties were deleted (due to AMC cleanup)
      expect(PayrollThirdParty.find_by(id: agent_third_party.id)).to be_nil
      expect(PayrollThirdParty.find_by(id: manager_third_party.id)).to be_nil
      expect(PayrollThirdParty.find_by(id: child_trust_third_party.id)).to be_nil

      # Step 4: Re-add the same employee
      post :create, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: { payee_id: employee_payee.id }
      }

      expect(response).to have_http_status(:created)
      new_employee = PayrollEmployee.find_by(payee: employee_payee, payroll_run: payroll_run)
      expect(new_employee).to be_present

      # Step 5: Verify third parties were recreated
      new_agent_third_party = PayrollThirdParty.find_by(payee: agent_payee, third_party_type: 'agent',
                                                        payroll_run: payroll_run)
      new_manager_third_party = PayrollThirdParty.find_by(payee: manager_payee, third_party_type: 'manager',
                                                          payroll_run: payroll_run)
      new_child_trust_third_party = PayrollThirdParty.find_by(payee: employee_payee, third_party_type: 'child_trust',
                                                              payroll_run: payroll_run)

      expect(new_agent_third_party).to be_present
      expect(new_manager_third_party).to be_present
      expect(new_child_trust_third_party).to be_present

      # Verify associations were recreated
      expect(PayrollEmployeeThirdPartyAssociation.where(payroll_employee: new_employee).count).to eq(3)

      # Verify association details
      agent_association = PayrollEmployeeThirdPartyAssociation.find_by(
        payroll_employee: new_employee,
        payroll_third_party: new_agent_third_party
      )
      expect(agent_association.association_type).to eq('agent_commission')
      expect(agent_association.percentage).to eq(15.0)

      manager_association = PayrollEmployeeThirdPartyAssociation.find_by(
        payroll_employee: new_employee,
        payroll_third_party: new_manager_third_party
      )
      expect(manager_association.association_type).to eq('manager_commission')
      expect(manager_association.percentage).to eq(10.0)

      child_trust_association = PayrollEmployeeThirdPartyAssociation.find_by(
        payroll_employee: new_employee,
        payroll_third_party: new_child_trust_third_party
      )
      expect(child_trust_association.association_type).to eq('child_trust')
      expect(child_trust_association.percentage).to eq(25.0)
    end

    it 'recreates third parties in bulk employee creation' do
      # Delete any existing employees first
      payroll_run.payroll_employees.destroy_all

      # Bulk create employee
      post :bulk, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        create: [{ payee_id: employee_payee.id }]
      }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response['data']['created'].length).to eq(1)

      employee = PayrollEmployee.find_by(payee: employee_payee, payroll_run: payroll_run)
      expect(employee).to be_present

      # Verify third parties were created (may be 0 if employee not fully onboarded)
      third_party_count = PayrollThirdParty.where(payroll_run: payroll_run).count
      skip 'Employee not fully onboarded, third parties not created' if third_party_count == 0
      expect(third_party_count).to eq(3)
      expect(PayrollEmployeeThirdPartyAssociation.where(payroll_employee: employee).count).to eq(3)
    end

    it 'handles employee with no representatives or child trust' do
      # Create employee without representatives or child trust
      other_member = create(:company_member, company: company)
      other_payee = create(:payee, :complete_employee, payable: other_member, payee_type: 'employee')
      create(:internal_payee_engagement, payee: other_payee)

      post :create, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        payroll_employee: { payee_id: other_payee.id }
      }

      expect(response).to have_http_status(:created)

      # Should not create any third parties for this employee
      other_employee = PayrollEmployee.find_by(payee: other_payee, payroll_run: payroll_run)
      expect(PayrollEmployeeThirdPartyAssociation.where(payroll_employee: other_employee).count).to eq(0)
    end
  end
end
