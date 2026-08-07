require 'rails_helper'

RSpec.describe PayrollThirdPartiesController, type: :controller do
  include_context 'payroll runs controller setup'

  let(:payroll_run) do
    run = build(:payroll_run, company: company, payroll_config: payroll_config)
    run.save(validate: false)
    run
  end

  let!(:contractor_payee) do
    create(:payee, :complete_contractor, payable: create(:external_company_member, company: company),
                                         payee_type: 'contractor')
  end

  before do
    controller.instance_variable_set(:@company, company)
    controller.instance_variable_set(:@payroll_run, payroll_run)
    session[:user_profile_id] = user_profile.id
    session[:current_company_id] = company.id
  end

  describe 'Greenroom fee calculation for contractors' do
    it 'calculates Greenroom fee correctly after amount update' do
      # Step 1: Create third parties
      post :create, params: { company_id: company.id, payroll_run_id: payroll_run.id }
      expect(response).to have_http_status(:ok)

      # Step 2: Update contractor net pay via bulk operation
      contractor_third_party = PayrollThirdParty.find_by(payee: contractor_payee, third_party_type: 'contractor')
      expect(contractor_third_party).to be_present

      post :bulk, params: {
        company_id: company.id,
        payroll_run_id: payroll_run.id,
        update: [{
          id: contractor_third_party.id,
          amount: 3000.0
        }]
      }
      expect(response).to have_http_status(:ok)

      # Step 3: Trigger employer fringe recalculation by updating the third party
      contractor_third_party.reload
      contractor_third_party.payroll_line_items.each do |line_item|
        line_item.employer_fringes.each(&:save!)
      end

      # Step 4: Verify Greenroom fee is calculated
      contractor_third_party.reload
      line_item = contractor_third_party.payroll_line_items.first
      expect(line_item).to be_present

      greenroom_fringe = line_item.employer_fringes.find_by(fringe_type: 'greenroom_fee')
      expect(greenroom_fringe).to be_present
      expect(greenroom_fringe.rate).to eq(0.5)
      expect(greenroom_fringe.calculation_basis).to eq('gross_wages')

      # Expected: 3000.0 * 0.5% = 15.0
      expect(greenroom_fringe.calculated_amount).to eq(15.0)
    end

    it 'recalculates Greenroom fee when amount changes' do
      # Create contractor third party with initial amount
      contractor_third_party = build(:payroll_third_party,
                                     payroll_run: payroll_run,
                                     payee: contractor_payee,
                                     third_party_type: 'contractor',
                                     amount: 1000.0)
      contractor_third_party.save(validate: false)

      line_item = contractor_third_party.payroll_line_items.first
      greenroom_fringe = line_item.employer_fringes.find_by(fringe_type: 'greenroom_fee')

      # Initial calculation: 1000.0 * 0.5% = 5.0
      expect(greenroom_fringe.calculated_amount).to eq(5.0)

      # Update amount
      contractor_third_party.update!(amount: 3000.0)

      # Verify recalculation: 3000.0 * 0.5% = 15.0
      greenroom_fringe.reload
      expect(greenroom_fringe.calculated_amount).to eq(15.0)
    end

    it 'shows correct Greenroom fee in API response' do
      # Create and update contractor
      contractor_third_party = build(:payroll_third_party,
                                     payroll_run: payroll_run,
                                     payee: contractor_payee,
                                     third_party_type: 'contractor',
                                     amount: 3000.0)
      contractor_third_party.save(validate: false)

      get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }
      expect(response).to have_http_status(:ok)

      json_response = response.parsed_body
      contractors = json_response['data']['contractors']
      expect(contractors).not_to be_empty

      line_item = contractors.first['line_items'].first
      employer_fringe = line_item['employer_fringe']

      expect(employer_fringe).to be_present
      expect(employer_fringe['total']).to eq('15.0')

      greenroom_breakdown = employer_fringe['breakdowns'].find { |b| b['category'] == 'Greenroom fee' }
      expect(greenroom_breakdown).to be_present
      expect(greenroom_breakdown['amount']).to eq('15.0')
      expect(greenroom_breakdown['rate']).to eq('0.5')
      expect(greenroom_breakdown['calculation_basis']).to eq('gross_wages')
    end
  end
end
