RSpec.shared_context 'payroll controller setup' do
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
  let!(:payroll_employee) do
    payee = create(
      :payee, :complete_employee,
      payable: create(:company_member, company: company)
    )
    employee = build(:payroll_employee, payroll_run: payroll_run, payee: payee)
    employee.save(validate: false)
    employee
  end
  let!(:payroll_line_item) { create(:payroll_line_item, payrollable: payroll_employee) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
    allow(controller).to receive(:authorize).and_return(true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
  end
end
