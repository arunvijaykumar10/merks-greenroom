require 'rails_helper'

RSpec.describe PayrollReimbursementsController, type: :controller do
  it_behaves_like 'payroll bulk operations setup'
  it_behaves_like 'base bulk params'

  describe POST_BULK do
    let(:bulk_params) do
      base_bulk_params.merge(
        create: [
          { reimbursement_type: 'travel', amount: 150.0, description: 'Travel expenses' },
          { reimbursement_type: 'meals', amount: 75.0, description: 'Meal expenses' }
        ],
        update: [],
        delete: []
      )
    end

    it_behaves_like 'successful bulk creation', PayrollReimbursement, 2

    context WITH_THIRD_PARTY_REIMBURSEMENTS do
      let(:third_party) do
        party = build(:payroll_third_party, payroll_run: payroll_run)
        party.save(validate: false)
        party
      end

      let(:bulk_params) do
        {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          third_party_id: third_party.id,
          create: [
            { reimbursement_type: 'equipment', amount: 200.0, description: 'Equipment rental' }
          ],
          update: [],
          delete: []
        }
      end

      it CREATES_REIMBURSEMENTS_FOR_THIRD_PARTIES do
        expect do
          post :bulk, params: bulk_params
        end.to change(PayrollReimbursement, :count).by(1)

        reimbursement = PayrollReimbursement.last
        expect(reimbursement.reimbursable).to eq(third_party)
      end
    end

    context WITH_COMPLETE_CRUD_OPERATIONS do
      let!(:reimbursement1) do
        create(:payroll_reimbursement, reimbursable: payroll_employee, payroll_line_item: payroll_line_item)
      end
      let!(:reimbursement2) do
        create(:payroll_reimbursement, reimbursable: payroll_employee, payroll_line_item: payroll_line_item)
      end

      let(:bulk_params) do
        base_bulk_params.merge(
          create: [
            { reimbursement_type: 'new_expense', amount: 50.0, description: 'New expense' }
          ],
          update: [
            { id: reimbursement1.id, amount: 125.0, description: 'Updated expense' }
          ],
          delete: [reimbursement2.id]
        )
      end

      it HANDLES_CREATE_UPDATE_DELETE_IN_SINGLE_REQUEST do
        # +1 create, -1 delete
        expect do
          post :bulk, params: bulk_params
        end.not_to change(PayrollReimbursement, :count)
        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['data']['created'].size).to eq(1)
        expect(json_response['data']['updated'].size).to eq(1)
        expect(json_response['data']['deleted'].size).to eq(1)

        expect(reimbursement1.reload.amount).to eq(125.0)
        expect(PayrollReimbursement.find_by(id: reimbursement2.id)).to be_nil
      end
    end
  end
end
