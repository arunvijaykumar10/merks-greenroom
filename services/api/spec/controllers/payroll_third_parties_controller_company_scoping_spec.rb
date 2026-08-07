require 'rails_helper'

RSpec.describe PayrollThirdPartiesController, type: :controller do
  describe 'Company Scoping for Third Parties' do
    let(:user_profile) { create(:user_profile, active: true) }
    let(:admin_role) { create(:access_role, :admin) }

    # Create two companies for the same user
    let(:company_a) { create(:company, owned_by: user_profile) }
    let(:company_b) { create(:company, owned_by: user_profile) }

    # Create company members for both companies
    let!(:company_member_a) do
      create(:company_member, profile: user_profile, company: company_a, access_role: admin_role)
    end
    let!(:company_member_b) do
      create(:company_member, profile: user_profile, company: company_b, access_role: admin_role)
    end

    # Create payroll runs for both companies
    let(:payroll_run_a) do
      run = build(:payroll_run, company: company_a)
      run.save(validate: false)
      run
    end
    let(:payroll_run_b) do
      run = build(:payroll_run, company: company_b)
      run.save(validate: false)
      run
    end

    # Create contractors and vendors for both companies
    let!(:contractor_a) do
      create(:payee, :complete_contractor, payable: create(:external_company_member, company: company_a),
                                           payee_type: 'contractor')
    end
    let!(:vendor_a) do
      create(:payee, :complete_contractor, payable: create(:external_company_member, company: company_a),
                                           payee_type: 'vendor')
    end
    let!(:contractor_b) do
      create(:payee, :complete_contractor, payable: create(:external_company_member, company: company_b),
                                           payee_type: 'contractor')
    end
    let!(:vendor_b) do
      create(:payee, :complete_contractor, payable: create(:external_company_member, company: company_b),
                                           payee_type: 'vendor')
    end

    before do
      allow(Current).to receive(:user_profile).and_return(user_profile)
      allow(controller).to receive(:verify_authorized)
      allow(controller).to receive(:authorize).and_return(true)
    end

    context 'when creating third parties for Company A' do
      before do
        allow(Current).to receive(:company).and_return(company_a)
      end

      it 'only creates third parties from Company A payees' do
        post :create, params: {
          company_id: company_a.id,
          payroll_run_id: payroll_run_a.id
        }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body

        # Verify third parties were created
        created_third_parties = payroll_run_a.payroll_third_parties.reload

        # Should only include payees from company_a
        payee_ids = created_third_parties.pluck(:payee_id)
        expect(payee_ids).to include(contractor_a.id, vendor_a.id)
        expect(payee_ids).not_to include(contractor_b.id, vendor_b.id)

        # Verify response structure
        expect(json_response['status']).to eq('success')
        expect(json_response['data']).to have_key('contractors')
        expect(json_response['data']).to have_key('vendors')
      end
    end

    context 'when creating third parties for Company B' do
      before do
        allow(Current).to receive(:company).and_return(company_b)
      end

      it 'only creates third parties from Company B payees' do
        post :create, params: {
          company_id: company_b.id,
          payroll_run_id: payroll_run_b.id
        }

        expect(response).to have_http_status(:ok)

        # Verify third parties were created
        created_third_parties = payroll_run_b.payroll_third_parties.reload

        # Should only include payees from company_b
        payee_ids = created_third_parties.pluck(:payee_id)
        expect(payee_ids).to include(contractor_b.id, vendor_b.id)
        expect(payee_ids).not_to include(contractor_a.id, vendor_a.id)
      end
    end

    context 'when user tries to access wrong company scope' do
      it 'prevents access to other company payroll runs' do
        # Try to access company_b's payroll run while scoped to company_a
        allow(Current).to receive(:company).and_return(company_a)

        post :create, params: {
          company_id: company_a.id,
          payroll_run_id: payroll_run_b.id # Wrong company's payroll run
        }

        expect(response).to have_http_status(:not_found)
        json_response = response.parsed_body
        expect(json_response['error']).to eq('Payroll run not found')
      end
    end

    context 'cross-company data isolation' do
      it 'ensures complete isolation between companies' do
        # Create third parties for both companies
        allow(Current).to receive(:company).and_return(company_a)
        post :create, params: {
          company_id: company_a.id,
          payroll_run_id: payroll_run_a.id
        }

        allow(Current).to receive(:company).and_return(company_b)
        post :create, params: {
          company_id: company_b.id,
          payroll_run_id: payroll_run_b.id
        }

        # Verify complete isolation
        third_parties_a = payroll_run_a.payroll_third_parties.includes(:payee)
        third_parties_b = payroll_run_b.payroll_third_parties.includes(:payee)

        # Company A should only have its own payees
        company_a_payee_ids = third_parties_a.map(&:payee).map { |p| p.payable.company_id }.uniq
        expect(company_a_payee_ids).to eq([company_a.id])

        # Company B should only have its own payees
        company_b_payee_ids = third_parties_b.map(&:payee).map { |p| p.payable.company_id }.uniq
        expect(company_b_payee_ids).to eq([company_b.id])

        # No cross-contamination
        expect(third_parties_a.pluck(:payee_id) & third_parties_b.pluck(:payee_id)).to be_empty
      end
    end
  end
end
