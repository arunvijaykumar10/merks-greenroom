require 'rails_helper'

RSpec.describe ReportsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let!(:company_member) { create(:company_member, company: company, profile: user_profile, access_role: admin_role) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company, period_start: Date.current - 7.days, period_end: Date.current)
    run.save(validate: false)
    run
  end
  let(:line_item) do
    payroll_employee = build(:payroll_employee, payroll_run: payroll_run)
    payroll_employee.save(validate: false)
    item = build(:payroll_line_item, payrollable: payroll_employee, line_item_data: line_item_data)
    item.save(validate: false)
    item
  end
  let(:line_item_data) do
    {
      'id' => 1,
      'payee_id' => 1,
      'full_name' => 'John Doe',
      'department' => 'Engineering',
      'net_pay' => 1000,
      'payee_type' => 'employee',
      'wages' => {
        'salary' => { 'performance' => 1000 },
        'salary_adjustments' => { 'breakdowns' => [] },
        'increments' => { 'breakdowns' => [] }
      },
      'deductions' => { 'breakdowns' => [] },
      'additions' => { 'breakdowns' => [] },
      'taxes' => { 'breakdowns' => [] }
    }
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:verify_authorized)
    session[:user_profile_id] = user_profile.id
    session[:current_company_id] = company.id
  end

  describe 'GET #consolidated' do
    context 'with valid parameters' do
      let(:params) do
        {
          company_id: company.id,
          report_start_date: '2024-01-01',
          report_end_date: '2024-12-30'
        }
      end

      before do
        line_item.update!(line_item_data: line_item_data)
        allow(payroll_run).to receive(:paydate).and_return(Date.parse('2024-06-15'))
        allow(payroll_run).to receive_message_chain(:payroll_employees, :joins, :pluck).and_return([line_item.id])
        allow(payroll_run).to receive_message_chain(:payroll_third_parties, :joins, :pluck).and_return([])
        allow(payroll_run).to receive_message_chain(:payroll_one_time_payees, :joins, :pluck).and_return([])
        allow(company).to receive(:payroll_runs).and_return([payroll_run])
      end

      it 'returns consolidated report data' do
        get :consolidated, params: params

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response).to have_key('report_period')
        expect(json_response).to have_key('summary')
      end
    end
  end

  describe 'GET #line_items' do
    context 'with valid parameters' do
      let(:params) do
        {
          company_id: company.id,
          report_start_date: '2024-01-02',
          report_end_date: '2024-12-29'
        }
      end
      let(:payrollable) do
        employee = build(:payroll_employee, payroll_run: payroll_run)
        employee.save(validate: false)
        employee
      end

      before do
        line_item.update!(line_item_data: line_item_data)
        allow(payroll_run).to receive(:paydate).and_return(Date.parse('2024-06-15'))
        allow(payroll_run).to receive_message_chain(:payroll_employees, :joins, :pluck).and_return([line_item.id])
        allow(payroll_run).to receive_message_chain(:payroll_third_parties, :joins, :pluck).and_return([])
        allow(payroll_run).to receive_message_chain(:payroll_one_time_payees, :joins, :pluck).and_return([])
        allow(company).to receive(:payroll_runs).and_return([payroll_run])
        allow(line_item).to receive(:payrollable).and_return(payrollable)
        allow(payrollable).to receive(:payee).and_return(double(payable: double(profile: double(first_name: 'John',
                                                                                                last_name: 'Doe'))))
      end

      it 'returns detailed line items report' do
        get :line_items, params: params

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response).to have_key('report_period')
        expect(json_response).to have_key('line_items')
      end
    end
  end

  describe 'private methods' do
    let(:params) do
      {
        company_id: company.id,
        report_start_date: '2024-01-03',
        report_end_date: '2024-12-31'
      }
    end

    before do
      controller.params = ActionController::Parameters.new(params)
      # Mock the set_company method to set @company
      allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
      controller.send(:set_company)
      allow(company).to receive(:payroll_runs).and_return([payroll_run])
      allow(payroll_run).to receive_messages(payroll_employees: double(joins: double(pluck: [])),
                                             payroll_third_parties: double(joins: double(pluck: [])), payroll_one_time_payees: double(joins: double(pluck: [])))
      allow(PayrollLineItem).to receive(:where).and_return([])
    end

    it 'builds payee type summary' do
      result = controller.send(:build_payee_type_summary, [])
      expect(result).to have_key(:employees)
      expect(result).to have_key(:vendors)
      expect(result).to have_key(:contractors)
    end
  end

  describe '#group_by_payee_type' do
    let(:employee_item) { double('LineItem', line_item_data: { 'payee_type' => 'employee' }) }
    let(:loanout_item) { double('LineItem', line_item_data: { 'payee_type' => 'employee' }) }
    let(:contractor_item) { double('LineItem', line_item_data: { 'payee_type' => 'contractor' }) }
    let(:vendor_item) { double('LineItem', line_item_data: { 'payee_type' => 'vendor' }) }
    let(:bill_item) { double('LineItem', line_item_data: { 'payee_type' => 'vendor' }) }

    before do
      allow(employee_item).to receive(:[]).with('category').and_return(nil)
      allow(loanout_item).to receive(:[]).with('category').and_return('loanout')
      allow(contractor_item).to receive(:[]).with('category').and_return(nil)
      allow(vendor_item).to receive(:[]).with('category').and_return(nil)
      allow(bill_item).to receive(:[]).with('category').and_return('one-time bills')
    end

    it 'groups items by payee type correctly' do
      items = [employee_item, loanout_item, contractor_item, vendor_item, bill_item]
      result = controller.send(:group_by_payee_type, items)

      expect(result[:employees]).to eq([employee_item])
      expect(result[:loanouts]).to eq([loanout_item])
      expect(result[:contractors]).to eq([contractor_item])
      expect(result[:vendors]).to eq([vendor_item])
      expect(result[:bills]).to eq([bill_item])
    end
  end

  describe '#build_line_item_with_payee_details' do
    let(:mock_line_item) { double('LineItem', id: 1) }
    let(:payroll_one_time_payee) { double('PayrollOneTimePayee', company_name: 'Test Company', ein: '12-3456789') }
    let(:mock_data) do
      {
        'payee_type' => 'vendor',
        'net_pay' => 1000,
        'email' => 'test@example.com',
        'department' => 'IT',
        'work_state' => 'CA'
      }
    end

    before do
      # Mock addresses for PayrollOneTimePayee
      mock_address = double('Address', state: 'CA')
      mock_addresses = double('Addresses')
      allow(mock_addresses).to receive(:primary).and_return([mock_address])

      allow(mock_line_item).to receive_messages(payrollable: payroll_one_time_payee, line_item_data: mock_data)
      allow(payroll_one_time_payee).to receive(:is_a?).with(PayrollOneTimePayee).and_return(true)
      allow(payroll_one_time_payee).to receive(:addresses).and_return(mock_addresses)
      allow(controller).to receive_messages(build_items_summary: { 'Fee' => 1000 },
                                            build_employer_fringe_summary: {
                                              total: 0, breakdowns: []
                                            })
    end

    it 'builds line item with payee details for one-time payee' do
      result = controller.send(:build_line_item_with_payee_details, mock_line_item)

      expect(result[:line_item_id]).to eq(1)
      expect(result[:payee_details][:first_name]).to eq('Test Company')
      expect(result[:payee_details][:tax_id]).to eq('12-3456789')
      expect(result[:net_pay]).to eq(1000)
    end
  end
end
