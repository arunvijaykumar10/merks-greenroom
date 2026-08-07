require 'rails_helper'

RSpec.describe PayrollAllowancesController, type: :controller do
  it_behaves_like 'payroll bulk operations setup'
  it_behaves_like 'base bulk params'

  describe POST_BULK do
    let(:bulk_params) do
      base_bulk_params.merge(
        create: [
          { allowance_type: 'per_diem', amount: 50.0, description: 'Daily allowance', cost_code: '5102',
            class_code: '5000' },
          { allowance_type: 'travel', amount: 100.0, description: 'Travel allowance', cost_code: '5102',
            class_code: '5000' }
        ],
        update: [],
        delete: []
      )
    end

    it_behaves_like 'successful bulk creation', PayrollAllowance, 2

    it 'returns no errors' do
      post :bulk, params: bulk_params
      json_response = response.parsed_body
      expect(json_response['data']['errors']).to be_empty
    end

    context WITH_UPDATE_OPERATIONS do
      let!(:allowance) do
        create(:payroll_allowance, payroll_employee: payroll_employee, payroll_line_item: payroll_line_item)
      end

      let(:bulk_params) do
        base_bulk_params.merge(
          create: [],
          update: [
            { id: allowance.id, amount: 75.0, description: 'Updated allowance' }
          ],
          delete: []
        )
      end

      it UPDATES_ALLOWANCES_SUCCESSFULLY do
        post :bulk, params: bulk_params

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['data']['updated'].size).to eq(1)
        expect(allowance.reload.amount).to eq(75.0)
      end
    end

    context WITH_DELETE_OPERATIONS do
      let!(:allowance1) do
        create(:payroll_allowance, payroll_employee: payroll_employee, payroll_line_item: payroll_line_item)
      end
      let!(:allowance2) do
        create(:payroll_allowance, payroll_employee: payroll_employee, payroll_line_item: payroll_line_item)
      end

      let(:bulk_params) do
        base_bulk_params.merge(
          create: [],
          update: [],
          delete: [allowance1.id, allowance2.id]
        )
      end

      it DELETES_ALLOWANCES_SUCCESSFULLY do
        expect do
          post :bulk, params: bulk_params
        end.to change(PayrollAllowance, :count).by(-2)

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['data']['deleted'].size).to eq(2)
      end
    end
  end
end
