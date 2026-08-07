require 'rails_helper'

RSpec.describe PayrollIncrementsController, type: :controller do
  it_behaves_like 'payroll bulk operations setup'
  it_behaves_like 'base bulk params'

  describe POST_BULK do
    let(:bulk_params) do
      base_bulk_params.merge(
        create: [
          { increment_type: 'overtime', rate: 30.0, units: 2.0, amount: 60.0 },
          { increment_type: 'bonus', rate: 100.0, units: 1.0, amount: 100.0 }
        ],
        update: [],
        delete: []
      )
    end

    it_behaves_like 'successful bulk creation', PayrollIncrement, 2

    context WITH_MIXED_OPERATIONS do
      let!(:increment) do
        create(:payroll_increment, payroll_employee: payroll_employee, payroll_line_item: payroll_line_item)
      end

      let(:bulk_params) do
        base_bulk_params.merge(
          create: [
            { increment_type: 'overtime', rate: 25.0, units: 4.0, amount: 100.0 }
          ],
          update: [
            { id: increment.id, rate: 35.0, units: 3.0, amount: 105.0 }
          ],
          delete: []
        )
      end

      it HANDLES_MIXED_CREATE_AND_UPDATE_OPERATIONS do
        expect do
          post :bulk, params: bulk_params
        end.to change(PayrollIncrement, :count).by(1)

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response['data']['created'].size).to eq(1)
        expect(json_response['data']['updated'].size).to eq(1)
        expect(increment.reload.rate).to eq(35.0)
      end
    end
  end
end
