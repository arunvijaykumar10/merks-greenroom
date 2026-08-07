RSpec.shared_context 'payroll bulk operations setup' do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, company: company, profile: user_profile, access_role: admin_role) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:payee) { create(:payee, :employee, payable: create(:company_member, company: company)) }
  let(:payroll_employee) do
    employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee)
    employee.save(validate: false)
    employee
  end
  let(:payroll_line_item) { payroll_employee.payroll_line_items.first }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:verify_authorized)
    company_member
  end
end

RSpec.shared_examples 'successful bulk creation' do |model_class, count|
  it "creates multiple #{model_class.name.underscore.humanize.downcase} successfully" do
    expect do
      post :bulk, params: bulk_params
    end.to change(model_class, :count).by(count)

    expect(response).to have_http_status(:ok)
    json_response = JSON.parse(response.body)
    expect(json_response['status']).to eq('success')
    expect(json_response['data']['created'].size).to eq(count)
  end
end

RSpec.shared_context 'base bulk params' do
  let(:base_bulk_params) do
    {
      company_id: company.id,
      payroll_run_id: payroll_run.id,
      payroll_employee_id: payroll_employee.id
    }
  end
end
