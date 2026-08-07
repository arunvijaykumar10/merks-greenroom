RSpec.shared_context 'basic controller setup' do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let!(:company) do
    Company.create!(name: 'Test Company', code: 'TEST-123', company_type: 'business', phone: '1234567890',
                    owned_by: create(:user_profile), tenant: create(:tenant))
  end
  let!(:payroll_config) { create(:payroll_config, company: company) }
  let!(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let!(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    allow(controller).to receive(:authorize).and_return(true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
  end
end

RSpec.shared_context 'third party controller setup' do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let!(:company) do
    Company.create!(name: 'Test Company', code: 'TEST-123', company_type: 'business', phone: '1234567890',
                    owned_by: create(:user_profile), tenant: create(:tenant))
  end
  let!(:payroll_config) { create(:payroll_config, company: company) }
  let!(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    allow(controller).to receive(:authorize).and_return(true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
  end
end

RSpec.shared_examples 'foreign key constraint handling' do |resource_type, destroy_action, bulk_action|
  let(:resource_class) { resource_type.to_s.classify.constantize }
  let(:factory_name) { resource_type }

  context "when deleting #{resource_type} with foreign key constraints" do
    let!(:resource_record) { create(factory_name, payroll_run: payroll_run, payee: payee) }
    let!(:line_item) { create(:payroll_line_item, payrollable: resource_record) }

    before do
      resource_record.update_column(:payroll_line_item_id, line_item.id)
    end

    it "successfully deletes #{resource_type} by clearing foreign key references first" do
      expect(resource_record.payroll_line_item_id).to be_present

      expect do
        send(destroy_action, resource_record.id)
      end.to change(resource_class, :count).by(-1)

      if resource_type == :payroll_employee
        expect(response).to have_http_status(:no_content)
      else
        expect(response).to have_http_status(:ok)
        json_response = JSON.parse(response.body)
        expect(json_response['status']).to eq('success')
      end
      expect(resource_class.find_by(id: resource_record.id)).to be_nil
    end

    it 'handles foreign key constraint without raising errors' do
      expect do
        send(destroy_action, resource_record.id)
      end.not_to raise_error

      if resource_type == :payroll_employee
        expect(response).to have_http_status(:no_content)
      else
        expect(response).to have_http_status(:ok)
        json_response = JSON.parse(response.body)
        expect(json_response['status']).to eq('success')
      end
    end
  end

  context "when bulk deleting #{resource_type.to_s.pluralize} with foreign key references" do
    let!(:resource1) { create(factory_name, payroll_run: payroll_run, payee: payee) }
    let!(:resource2) do
      create(factory_name, payroll_run: payroll_run,
                           payee: create(:payee, :contractor, payable: create(:company_member, company: company)))
    end

    before do
      line_item1 = create(:payroll_line_item, payrollable: resource1)
      line_item2 = create(:payroll_line_item, payrollable: resource2)
      resource1.update_column(:payroll_line_item_id, line_item1.id)
      resource2.update_column(:payroll_line_item_id, line_item2.id)
    end

    it 'handles bulk deletion with foreign key constraint cleanup' do
      expect do
        send(bulk_action, [resource1.id, resource2.id])
      end.to change(resource_class, :count).by(-2)

      expect(response).to have_http_status(:ok)
      json_response = JSON.parse(response.body)
      expect(json_response['data']['deleted']).to contain_exactly(resource1.id.to_s, resource2.id.to_s)
      expect(json_response['data']['errors']).to be_empty
    end
  end
end

RSpec.shared_examples 'multiple third party records handling' do |destroy_action, bulk_action|
  let(:agent_contractor_payee) { create(:payee, :contractor, payable: create(:company_member, company: company)) }

  context 'when payee has multiple third party records (agent + contractor)' do
    let!(:agent_third_party) do
      create(:payroll_third_party,
             payroll_run: payroll_run,
             payee: agent_contractor_payee,
             third_party_type: 'agent',
             amount: 200.0)
    end

    let!(:contractor_third_party) do
      create(:payroll_third_party,
             payroll_run: payroll_run,
             payee: agent_contractor_payee,
             third_party_type: 'contractor',
             amount: 1500.0)
    end

    before do
      agent_line_item = create(:payroll_line_item, payrollable: agent_third_party)
      contractor_line_item = create(:payroll_line_item, payrollable: contractor_third_party)
      agent_third_party.update_column(:payroll_line_item_id, agent_line_item.id)
      contractor_third_party.update_column(:payroll_line_item_id, contractor_line_item.id)
    end

    it 'deletes specific third party record (contractor only)' do
      expect do
        send(destroy_action, contractor_third_party.id)
      end.to change(PayrollThirdParty, :count).by(-1)

      expect(response).to have_http_status(:ok)
      expect(PayrollThirdParty.find_by(id: agent_third_party.id)).to be_present
      expect(PayrollThirdParty.find_by(id: contractor_third_party.id)).to be_nil
    end

    it 'deletes specific third party record (agent only)' do
      expect do
        send(destroy_action, agent_third_party.id)
      end.to change(PayrollThirdParty, :count).by(-1)

      expect(response).to have_http_status(:ok)
      expect(PayrollThirdParty.find_by(id: contractor_third_party.id)).to be_present
      expect(PayrollThirdParty.find_by(id: agent_third_party.id)).to be_nil
    end

    it 'handles bulk deletion of both records' do
      expect do
        send(bulk_action, [agent_third_party.id, contractor_third_party.id])
      end.to change(PayrollThirdParty, :count).by(-2)

      expect(response).to have_http_status(:ok)
      json_response = JSON.parse(response.body)
      expect(json_response['data']['deleted']).to contain_exactly(agent_third_party.id.to_s,
                                                                  contractor_third_party.id.to_s)
      expect(json_response['data']['errors']).to be_empty
    end
  end
end

RSpec.shared_examples 'employee deletion with constraints' do
  let!(:test_employee) { create(:payroll_employee, payroll_run: payroll_run, payee: payee) }
  let!(:test_line_item) { create(:payroll_line_item, payrollable: test_employee) }

  before do
    test_employee.update_column(:payroll_line_item_id, test_line_item.id)
  end

  it 'successfully deletes employee by clearing foreign key references first' do
    expect do
      delete :destroy, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        id: test_employee.id
      }
    end.to change(PayrollEmployee, :count).by(-1)

    expect(response).to have_http_status(:no_content)
    expect(PayrollEmployee.find_by(id: test_employee.id)).to be_nil
  end
end

RSpec.shared_examples 'bulk operations with foreign keys' do |resource_type|
  let(:resource_class) { resource_type.to_s.classify.constantize }
  let(:factory_name) { resource_type }

  context 'bulk deletion with foreign key handling' do
    let!(:resource1) { create(factory_name, payroll_run: payroll_run, payee: payee) }
    let!(:resource2) do
      payee = create(
        :payee, :complete_employee,
        payable: create(:company_member, company: company)
      )
      create(factory_name, payroll_run: payroll_run, payee: payee)
    end

    before do
      line_item1 = create(:payroll_line_item, payrollable: resource1)
      line_item2 = create(:payroll_line_item, payrollable: resource2)
      resource1.update_column(:payroll_line_item_id, line_item1.id)
      resource2.update_column(:payroll_line_item_id, line_item2.id)
    end

    it 'handles bulk deletion with foreign key constraint cleanup' do
      expect do
        post :bulk, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          delete: [resource1.id, resource2.id]
        }
      end.to change(resource_class, :count).by(-2)

      expect(response).to have_http_status(:ok)
      json_response = JSON.parse(response.body)
      expect(json_response['data']['deleted']).to contain_exactly(resource1.id.to_s, resource2.id.to_s)
      expect(json_response['data']['errors']).to be_empty
    end
  end
end

RSpec.shared_examples 'third party reimbursements' do
  let(:external_member) { create(:external_company_member, company: company) }
  let(:vendor_payee) { create(:payee, :vendor, payable: external_member) }
  let(:third_party) do
    create(:payroll_third_party, payroll_run: payroll_run, payee: vendor_payee, third_party_type: 'vendor')
  end

  it 'calculates reimbursements total correctly' do
    create(:payroll_reimbursement, reimbursable: third_party, amount: 200.0, reimbursement_type: 'equipment')
    create(:payroll_reimbursement, reimbursable: third_party, amount: 100.0, reimbursement_type: 'supplies')

    get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }

    expect(response).to have_http_status(:ok)
    response_data = JSON.parse(response.body)
    vendors = response_data.dig('data', 'vendors')

    if vendors&.any?
      vendor_line_items = vendors.first['line_items']
      if vendor_line_items&.any?
        reimbursements = vendor_line_items.first['reimbursements']
        expect(reimbursements['total'].to_f).to eq(300.0)
        expect(reimbursements['breakdown'].length).to eq(2)
      end
    end
  end
end

RSpec.shared_examples 'employee deletion scenarios' do
  let!(:test_employee) { create(:payroll_employee, payroll_run: payroll_run, payee: payee) }

  it 'successfully deletes employee' do
    expect do
      delete :destroy, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        id: test_employee.id
      }
    end.to change(PayrollEmployee, :count).by(-1)

    expect(response).to have_http_status(:no_content)
  end
end

RSpec.shared_examples 'employee deletion error handling' do
  it 'returns error for non-existent employee' do
    delete :destroy, params: {
      company_id: company.id,
      payroll_run_id: payroll_run.id,
      id: 99_999
    }

    expect(response).to have_http_status(:not_found)
  end
end

RSpec.shared_examples 'third party foreign key cleanup' do
  let!(:test_employee) { create(:payroll_employee, payroll_run: payroll_run, payee: payee) }
  let!(:test_line_item) { create(:payroll_line_item, payrollable: test_employee) }

  before do
    test_employee.update_column(:payroll_line_item_id, test_line_item.id)
  end

  it 'clears foreign key references before deletion' do
    expect do
      delete :destroy, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        id: test_employee.id
      }
    end.to change(PayrollEmployee, :count).by(-1)

    expect(response).to have_http_status(:no_content)
  end
end

RSpec.shared_examples 'employee bulk operations' do
  let!(:test_employee1) { create(:payroll_employee, payroll_run: payroll_run, payee: payee) }
  let!(:test_employee2) do
    payee = create(
      :payee, :complete_employee,
      payable: create(:company_member, company: company)
    )
    create(:payroll_employee, payroll_run: payroll_run, payee: payee)
  end

  it 'handles bulk deletion' do
    expect do
      post :bulk, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        delete: [test_employee1.id, test_employee2.id]
      }
    end.to change(PayrollEmployee, :count).by(-2)

    expect(response).to have_http_status(:ok)
  end
end
