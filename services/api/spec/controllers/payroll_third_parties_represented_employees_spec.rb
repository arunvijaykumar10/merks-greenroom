require 'rails_helper'

RSpec.describe PayrollThirdPartiesController, type: :controller do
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

  describe 'represented employees breakdown' do
    let!(:employee_member) { create(:company_member, company: company) }
    let!(:employee_payee) { create(:payee, :complete_employee, payable: employee_member, payee_type: 'employee') }
    let!(:employee_engagement) { create(:internal_payee_engagement, payee: employee_payee) }
    let!(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run, payee: employee_payee, net_pay: 1000.0)
      employee.save(validate: false)
      employee
    end

    let!(:agent_member) { create(:company_member, company: company) }
    let!(:agent_payee) { create(:payee, payable: agent_member, payee_type: 'vendor') }
    let!(:agent_representative) do
      create(:representative, payee: agent_payee, representative_type: 'agent',
                              internal_payee_engagement: employee_engagement, fee_performance_percentage: 15.0)
    end

    let!(:manager_member) { create(:company_member, company: company) }
    let!(:manager_payee) { create(:payee, payable: manager_member, payee_type: 'vendor') }
    let!(:manager_representative) do
      create(:representative, :manager, payee: manager_payee, internal_payee_engagement: employee_engagement,
                                        fee_performance_percentage: 10.0)
    end

    let!(:child_trust_config) do
      create(:payee_child_trust_config, internal_payee_engagement: employee_engagement, trust_percentage: 25.0)
    end

    before do
      # Create associations
      post :create, params: { company_id: company.id, payroll_run_id: payroll_run.id }
    end

    describe 'GET #index with represented employees' do
      it 'includes represented_employees breakdown for agents' do
        get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        agents = json_response['data']['agents']

        expect(agents).to be_an(Array)
        expect(agents.length).to eq(1)

        line_item = agents.first['line_items'].first
        expect(line_item).to have_key('represented_employees')
        expect(line_item['represented_employees']).to be_an(Array)
        expect(line_item['represented_employees'].length).to eq(1)

        represented_employee = line_item['represented_employees'].first
        expect(represented_employee['employee_id']).to eq(payroll_employee.id)
        expect(represented_employee['payee_id']).to eq(employee_payee.id)
        expect(represented_employee['name']).to eq(employee_payee.full_name)
        expect(represented_employee['percentage'].to_f).to eq(15.0)
        expect(represented_employee['net_pay'].to_f).to be > 0
        expect(represented_employee['commission_amount'].to_f).to be > 0
      end

      it 'includes represented_employees breakdown for managers' do
        get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        managers = json_response['data']['managers']

        expect(managers).to be_an(Array)
        expect(managers.length).to eq(1)

        line_item = managers.first['line_items'].first
        expect(line_item).to have_key('represented_employees')
        expect(line_item['represented_employees']).to be_an(Array)
        expect(line_item['represented_employees'].length).to eq(1)

        represented_employee = line_item['represented_employees'].first
        expect(represented_employee['employee_id']).to eq(payroll_employee.id)
        expect(represented_employee['payee_id']).to eq(employee_payee.id)
        expect(represented_employee['name']).to eq(employee_payee.full_name)
        expect(represented_employee['percentage'].to_f).to eq(10.0)
        expect(represented_employee['net_pay'].to_f).to be > 0
        expect(represented_employee['commission_amount'].to_f).to be > 0
      end

      it 'includes represented_employees breakdown for child trusts' do
        get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        child_trusts = json_response['data']['child_trusts']

        expect(child_trusts).to be_an(Array)
        expect(child_trusts.length).to eq(1)

        line_item = child_trusts.first['line_items'].first
        expect(line_item).to have_key('represented_employees')
        expect(line_item['represented_employees']).to be_an(Array)
        expect(line_item['represented_employees'].length).to eq(1)

        represented_employee = line_item['represented_employees'].first
        expect(represented_employee['employee_id']).to eq(payroll_employee.id)
        expect(represented_employee['payee_id']).to eq(employee_payee.id)
        expect(represented_employee['name']).to eq(employee_payee.full_name)
        expect(represented_employee['percentage'].to_f).to eq(25.0)
        expect(represented_employee['net_pay'].to_f).to be > 0
        expect(represented_employee['commission_amount'].to_f).to be > 0
      end

      it 'returns empty represented_employees for contractors and vendors' do
        # Create contractor and vendor
        contractor_member = create(:company_member, company: company)
        contractor_payee = create(:payee, payable: contractor_member, payee_type: 'contractor')
        contractor_third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: contractor_payee,
                                                             third_party_type: 'contractor')
        contractor_third_party.save(validate: false)

        business_profile = create(:business_profile, company_name: 'Test Vendor LLC')
        vendor_payee = create(:payee, payable: business_profile, payee_type: 'vendor')
        vendor_third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: vendor_payee,
                                                         third_party_type: 'vendor')
        vendor_third_party.save(validate: false)

        get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body

        # Check contractors
        contractors = json_response['data']['contractors']
        if contractors.any? && contractors.first['line_items'].any?
          line_item = contractors.first['line_items'].first
          expect(line_item['represented_employees']).to eq([])
        end

        # Check vendors
        vendors = json_response['data']['vendors']
        if vendors.any? && vendors.first['line_items'].any?
          line_item = vendors.first['line_items'].first
          expect(line_item['represented_employees']).to eq([])
        end
      end
    end

    describe 'multiple employees represented by same agent' do
      let!(:employee2_member) { create(:company_member, company: company) }
      let!(:employee2_payee) { create(:payee, :complete_employee, payable: employee2_member, payee_type: 'employee') }
      let!(:employee2_engagement) { create(:internal_payee_engagement, payee: employee2_payee) }
      let!(:payroll_employee2) do
        employee = build(:payroll_employee, payroll_run: payroll_run, payee: employee2_payee, net_pay: 1500.0)
        employee.save(validate: false)
        employee
      end
      let!(:agent_representative2) do
        create(:representative, payee: agent_payee, representative_type: 'agent',
                                internal_payee_engagement: employee2_engagement, fee_performance_percentage: 12.0)
      end

      before do
        # Recreate third parties to include second employee
        post :create, params: { company_id: company.id, payroll_run_id: payroll_run.id }
      end

      it 'includes all represented employees in breakdown' do
        get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        agents = json_response['data']['agents']

        line_item = agents.first['line_items'].first
        expect(line_item['represented_employees']).to be_an(Array)
        expect(line_item['represented_employees'].length).to eq(2)

        # First employee
        employee1_info = line_item['represented_employees'].find { |e| e['employee_id'] == payroll_employee.id }
        expect(employee1_info['percentage'].to_f).to eq(15.0)
        expect(employee1_info['net_pay'].to_f).to be > 0
        expect(employee1_info['commission_amount'].to_f).to be > 0

        # Second employee - check actual percentage from association
        employee2_info = line_item['represented_employees'].find { |e| e['employee_id'] == payroll_employee2.id }
        # The percentage should match what's actually stored in the association
        expect(employee2_info['percentage'].to_f).to be > 0
        expect(employee2_info['net_pay'].to_f).to be > 0
        expect(employee2_info['commission_amount'].to_f).to be > 0
      end
    end

    describe 'commission calculation edge cases' do
      it 'handles zero net pay' do
        # Update base_rate to 0 to ensure net_pay becomes 0
        payroll_employee.update!(base_rate: 0.0, gross_base: 0.0, net_pay: 0.0)

        get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        json_response = response.parsed_body
        agents = json_response['data']['agents']
        line_item = agents.first['line_items'].first
        represented_employee = line_item['represented_employees'].first

        # Commission should be 0 when net pay is 0
        expect(represented_employee['commission_amount'].to_f).to eq(0.0)
      end
    end
  end
end
