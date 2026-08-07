require 'rails_helper'

RSpec.describe AvailablePayeesController, type: :controller do
  include_context 'payroll controller setup'

  describe 'GET #employees' do
    let!(:company_member1) { create(:company_member, company: company) }
    let!(:company_member2) { create(:company_member, company: company) }
    let!(:employee_payee) { create(:payee, payable: company_member1, payee_type: 'employee') }
    let!(:loanout_payee) { create(:payee, payable: company_member2, payee_type: 'loanout') }
    let!(:contractor_payee) { create(:payee, payee_type: 'contractor') }

    let!(:actor_role) { create(:access_role, name: 'Actor') }
    let!(:director_role) { create(:access_role, name: 'Director') }
    let!(:employee_engagement) { create(:internal_payee_engagement, payee: employee_payee) }
    let!(:loanout_engagement) { create(:internal_payee_engagement, payee: loanout_payee) }
    let!(:employee_union_config) do
      create(:payee_union_config, internal_payee_engagement: employee_engagement, job_title: actor_role)
    end
    let!(:loanout_union_config) do
      create(:payee_union_config, internal_payee_engagement: loanout_engagement, job_title: director_role)
    end
    let!(:employee_pay_rate) do
      create(:payee_pay_rate, internal_payee_engagement: employee_engagement, amount: 50.0, period: 'hourly')
    end

    it 'returns available employee and loanout payees with required fields' do
      get :employees, params: { company_id: company.id, payroll_run_id: payroll_run.id }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body

      expect(json_response['status']).to eq('success')
      expect(json_response['data']['available_payees']).to be_an(Array)
      expect(json_response['data']['available_payees'].length).to eq(2)

      payees = json_response['data']['available_payees']

      # Check employee payee
      employee_data = payees.find { |p| p['payee_type'] == 'employee' }
      expect(employee_data).to be_present
      expect(employee_data['full_name']).to eq(employee_payee.full_name)
      expect(employee_data['payee_type']).to eq('employee')
      expect(employee_data['job_title']).to eq('Actor')
      expect(employee_data['email']).to eq(company_member1.profile.email)
      expect(employee_data['base_rate'].to_f).to eq(50.0)
      expect(employee_data['rate_period']).to eq('hourly')

      # Check loanout payee
      loanout_data = payees.find { |p| p['payee_type'] == 'loanout' }
      expect(loanout_data).to be_present
      expect(loanout_data['full_name']).to eq(loanout_payee.full_name)
      expect(loanout_data['payee_type']).to eq('loanout')
      expect(loanout_data['job_title']).to eq('Director')
      expect(loanout_data['email']).to eq(company_member2.profile.email)

      # Should not include contractor
      contractor_data = payees.find { |p| p['payee_type'] == 'contractor' }
      expect(contractor_data).to be_nil
    end

    it 'excludes payees already in payroll run' do
      employee = build(:payroll_employee, payroll_run: payroll_run, payee: employee_payee)
      employee.save(validate: false)

      get :employees, params: { company_id: company.id, payroll_run_id: payroll_run.id }

      json_response = response.parsed_body
      payees = json_response['data']['available_payees']

      expect(payees.length).to eq(1)
      expect(payees.first['payee_type']).to eq('loanout')
    end
  end

  describe 'GET #third_parties' do
    let!(:contractor_member) { create(:company_member, company: company) }
    let!(:vendor_business) { create(:business_profile) }
    let!(:vendor_external_member) do
      create(:external_company_member, company: company, business_profile: vendor_business)
    end
    let!(:contractor_payee) { create(:payee, payable: contractor_member, payee_type: 'contractor') }
    let!(:vendor_payee) { create(:payee, payable: vendor_external_member, payee_type: 'vendor') }
    let!(:employee_payee) { create(:payee, payee_type: 'employee') }

    it 'returns available contractor and vendor payees with required fields' do
      get :third_parties, params: { company_id: company.id, payroll_run_id: payroll_run.id }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body

      expect(json_response['status']).to eq('success')
      expect(json_response['data']['available_payees']).to be_an(Array)
      expect(json_response['data']['available_payees'].length).to eq(2)

      payees = json_response['data']['available_payees']

      # Check contractor payee
      contractor_data = payees.find { |p| p['payee_type'] == 'contractor' }
      expect(contractor_data).to be_present
      expect(contractor_data['full_name']).to eq(contractor_payee.full_name)
      expect(contractor_data['payee_type']).to eq('contractor')
      expect(contractor_data['email']).to eq(contractor_member.profile.email)

      # Check vendor payee
      vendor_data = payees.find { |p| p['payee_type'] == 'vendor' }
      expect(vendor_data).to be_present
      expect(vendor_data['full_name']).to eq(vendor_payee.full_name)
      expect(vendor_data['payee_type']).to eq('vendor')
      expect(vendor_data['email']).to eq(vendor_business.email)

      # Should not include employee
      employee_data = payees.find { |p| p['payee_type'] == 'employee' }
      expect(employee_data).to be_nil
    end

    it 'excludes payees already in payroll run as third parties' do
      third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: contractor_payee)
      third_party.save(validate: false)

      get :third_parties, params: { company_id: company.id, payroll_run_id: payroll_run.id }

      json_response = response.parsed_body
      payees = json_response['data']['available_payees']

      expect(payees.length).to eq(1)
      expect(payees.first['payee_type']).to eq('vendor')
    end
  end
end
