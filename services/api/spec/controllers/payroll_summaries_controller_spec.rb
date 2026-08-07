require 'rails_helper'

RSpec.describe PayrollSummariesController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:payroll_config) { create(:payroll_config, company: company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company, payroll_config: payroll_config)
    run.save(validate: false)
    run
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive(:verify_authorized)
    session[:user_profile_id] = user_profile.id
    session[:current_company_id] = company.id
  end

  describe 'GET #show' do
    let!(:company_member) { create(:company_member, company: company, profile: user_profile, access_role: admin_role) }

    context 'with vendor and contractor payees' do
      let!(:contractor_member) { create(:company_member, company: company) }
      let!(:contractor_payee) { create(:payee, :contractor, payable: contractor_member) }

      let!(:business_profile) { create(:business_profile, company_name: 'Test Vendor LLC') }
      let!(:external_member) { create(:external_company_member, business_profile: business_profile) }
      let!(:vendor_payee) { create(:payee, :vendor, payable: external_member) }

      let!(:contractor_third_party) do
        third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: contractor_payee,
                                                  third_party_type: 'contractor', amount: 1500.0)
        third_party.save(validate: false)
        third_party
      end
      let!(:vendor_third_party) do
        third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: vendor_payee,
                                                  third_party_type: 'vendor', amount: 2500.0)
        third_party.save(validate: false)
        third_party
      end

      before do
        # Populate line item data using the model method
        contractor_third_party.payroll_line_items.first.populate_line_item_data!
        vendor_third_party.payroll_line_items.first.populate_line_item_data!
      end

      context 'with zero amounts' do
        let!(:zero_contractor_member) { create(:company_member, company: company) }
        let!(:zero_contractor_payee) { create(:payee, :contractor, payable: zero_contractor_member) }
        let!(:zero_contractor) do
          third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: zero_contractor_payee,
                                                    third_party_type: 'contractor', amount: 0)
          third_party.save(validate: false)
          third_party
        end

        it 'raises validation error when populating line item data' do
          line_item = zero_contractor.payroll_line_items.first
          expect do
            line_item.populate_line_item_data!
          end.to raise_error("Amount must be greater than 0 for contractor: #{zero_contractor_payee.full_name}")
        end
      end

      it 'includes payees information for contractors' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body

        contractors_summary = json_response['summary']['contractors']
        expect(contractors_summary).to have_key('payees')
        expect(contractors_summary['payees']).to be_an(Array)
        expect(contractors_summary['payees'].length).to eq(1)

        contractor_info = contractors_summary['payees'].first
        expect(contractor_info['name']).to eq(contractor_payee.full_name)
        expect(contractor_info['amount']).to eq(1500.0)
        expect(contractor_info).to have_key('ssn_ein')
      end

      it 'includes payees information for vendors' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body

        vendors_summary = json_response['summary']['vendors']
        expect(vendors_summary).to have_key('payees')
        expect(vendors_summary['payees']).to be_an(Array)
        expect(vendors_summary['payees'].length).to eq(1)

        vendor_info = vendors_summary['payees'].first
        expect(vendor_info['name']).to eq(business_profile.company_name)
        expect(vendor_info['amount']).to eq(2500.0)
        expect(vendor_info).to have_key('ssn_ein')
      end

      it 'handles payees without tax profiles gracefully' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body

        contractors_summary = json_response['summary']['contractors']
        contractor_info = contractors_summary['payees'].first
        expect(contractor_info['ssn_ein']).to be_nil
      end

      it 'includes employer fringe information' do
        get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body

        contractors_summary = json_response['summary']['contractors']
        expect(contractors_summary).to have_key('employer_fringe')
        expect(contractors_summary['employer_fringe']).to have_key('total')
        expect(contractors_summary['employer_fringe']).to have_key('breakdowns')
      end
    end
  end
end
