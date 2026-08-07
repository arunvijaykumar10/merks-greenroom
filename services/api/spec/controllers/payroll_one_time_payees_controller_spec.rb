require 'rails_helper'

RSpec.describe PayrollOneTimePayeesController, type: :controller do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:user_profile) { create(:user_profile) }
  let(:payroll_one_time_payee) do
    payee = build(:payroll_one_time_payee, payroll_run: payroll_run)
    payee.save(validate: false)
    payee
  end

  before do
    allow(controller).to receive(:require_authentication)
    user_profile_double = double('UserProfile', id: user_profile.id, companies: [company], super_admin?: false)
    allow(Current).to receive_messages(user_profile: user_profile_double, company: company)

    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    allow(controller).to receive_messages(policy_scope: PayrollOneTimePayee.where(payroll_run: payroll_run),
                                          authorize: true)
  end

  describe 'GET #index' do
    it 'returns success status' do
      payroll_one_time_payee
      get :index, params: { company_id: company.id, payroll_run_id: payroll_run.id }
      expect(response).to have_http_status(:success)
    end
  end

  describe 'GET #show' do
    it 'returns success status' do
      get :show, params: { company_id: company.id, payroll_run_id: payroll_run.id, id: payroll_one_time_payee.id }
      expect(response).to have_http_status(:success)
    end
  end

  describe 'POST #create' do
    let(:valid_params) do
      {
        payroll_one_time_payee: {
          company_name: 'Test Company',
          ein: '12-3456789',
          amount: 1500.00,
          addresses_attributes: [
            {
              address_type: 'mailing',
              address_line_1: '123 Main St',
              city: 'New York',
              state: 'NY',
              zip_code: '10001'
            }
          ]
        }
      }
    end

    context 'with valid params' do
      it 'creates a new payroll one time payee' do
        expect do
          post :create, params: valid_params.merge(company_id: company.id, payroll_run_id: payroll_run.id)
        end.to change(PayrollOneTimePayee, :count).by(1)
        expect(response).to have_http_status(:created)
      end

      it 'sets created_by to current user' do
        post :create, params: valid_params.merge(company_id: company.id, payroll_run_id: payroll_run.id)
        created_payee = PayrollOneTimePayee.last
        expect(created_payee.created_by).to eq(user_profile.id)
      end
    end

    context 'with invalid params' do
      let(:invalid_params) do
        {
          payroll_one_time_payee: { company_name: '' }
        }
      end

      it 'returns unprocessable_content status' do
        post :create, params: invalid_params.merge(company_id: company.id, payroll_run_id: payroll_run.id)
        expect(response).to have_http_status(:unprocessable_content)
      end

      it 'returns validation errors' do
        post :create, params: invalid_params.merge(company_id: company.id, payroll_run_id: payroll_run.id)
        expect(response.parsed_body).to have_key('errors')
      end
    end
  end

  describe 'PATCH #update' do
    let(:update_params) do
      {
        payroll_one_time_payee: { company_name: UPDATED_COMPANY }
      }
    end

    context 'with valid params' do
      it 'updates the payroll one time payee' do
        patch :update,
              params: update_params.merge(company_id: company.id, payroll_run_id: payroll_run.id,
                                          id: payroll_one_time_payee.id)
        expect(response).to have_http_status(:success)
        expect(payroll_one_time_payee.reload.company_name).to eq(UPDATED_COMPANY)
      end
    end

    context 'with invalid params' do
      let(:invalid_update_params) do
        {
          payroll_one_time_payee: { company_name: '' }
        }
      end

      it 'returns unprocessable_content status' do
        patch :update,
              params: invalid_update_params.merge(company_id: company.id, payroll_run_id: payroll_run.id,
                                                  id: payroll_one_time_payee.id)
        expect(response).to have_http_status(:unprocessable_content)
      end
    end
  end

  describe 'DELETE #destroy' do
    it 'deletes the payroll one time payee' do
      delete :destroy, params: { company_id: company.id, payroll_run_id: payroll_run.id, id: payroll_one_time_payee.id }
      expect(response).to have_http_status(:no_content)
      expect { payroll_one_time_payee.reload }.to raise_error(ActiveRecord::RecordNotFound)
    end
  end

  describe 'POST #bulk' do
    let(:payee1) do
      payee = build(:payroll_one_time_payee, payroll_run: payroll_run, company_name: 'Company 1')
      payee.save(validate: false)
      payee
    end
    let(:payee2) do
      payee = build(:payroll_one_time_payee, payroll_run: payroll_run, company_name: 'Company 2')
      payee.save(validate: false)
      payee
    end

    context 'with update operations' do
      it 'processes update operations successfully' do
        payee1
        payee2
        allow(controller).to receive(:authorize).with(PayrollOneTimePayee).and_return(true)

        post :bulk, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          update: [
            { id: payee1.id, company_name: 'Updated Company 1' },
            { id: payee2.id, company_name: 'Updated Company 2' }
          ]
        }

        expect(response).to have_http_status(:success)
        response_data = response.parsed_body
        expect(response_data['status']).to eq('success')
        expect(response_data['message']).to eq('Bulk operations completed')
        expect(response_data['data']).to have_key('updated')
        expect(response_data['data']).to have_key('deleted')
        expect(response_data['data']).to have_key('errors')
      end

      it 'handles update errors' do
        payee1
        allow(controller).to receive(:authorize).with(PayrollOneTimePayee).and_return(true)
        allow_any_instance_of(PayrollOneTimePayee).to receive(:update!).and_raise(StandardError.new('Update failed'))

        post :bulk, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          update: [{ id: payee1.id, company_name: UPDATED_COMPANY }]
        }

        response_data = response.parsed_body
        expect(response_data['data']['errors']).to include('Update failed')
      end
    end

    context 'with delete operations' do
      it 'deletes multiple payees successfully' do
        payee1
        payee2
        allow(controller).to receive(:authorize).with(PayrollOneTimePayee).and_return(true)

        post :bulk, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          delete: [payee1.id, payee2.id]
        }

        expect(response).to have_http_status(:success)
        response_data = response.parsed_body
        expect(response_data['data']['deleted']).to contain_exactly(payee1.id.to_s, payee2.id.to_s)
        expect { payee1.reload }.to raise_error(ActiveRecord::RecordNotFound)
        expect { payee2.reload }.to raise_error(ActiveRecord::RecordNotFound)
      end

      it 'handles delete errors' do
        payee1
        allow(controller).to receive(:authorize).with(PayrollOneTimePayee).and_return(true)
        allow_any_instance_of(PayrollOneTimePayee).to receive(:destroy).and_raise(StandardError.new('Delete failed'))

        post :bulk, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          delete: [payee1.id]
        }

        response_data = response.parsed_body
        expect(response_data['data']['errors']).to include('Delete failed')
      end
    end

    context 'with mixed operations' do
      it 'handles both update and delete operations' do
        payee1
        payee2
        allow(controller).to receive(:authorize).with(PayrollOneTimePayee).and_return(true)

        post :bulk, params: {
          company_id: company.id,
          payroll_run_id: payroll_run.id,
          update: [{ id: payee1.id, company_name: UPDATED_COMPANY }],
          delete: [payee2.id]
        }

        expect(response).to have_http_status(:success)
        response_data = response.parsed_body
        expect(response_data['data']['deleted']).to contain_exactly(payee2.id.to_s)
        expect { payee2.reload }.to raise_error(ActiveRecord::RecordNotFound)
      end
    end

    context 'with empty operations' do
      it 'returns success with empty results' do
        allow(controller).to receive(:authorize).with(PayrollOneTimePayee).and_return(true)

        post :bulk, params: { company_id: company.id, payroll_run_id: payroll_run.id }

        expect(response).to have_http_status(:success)
        response_data = response.parsed_body
        expect(response_data['data']['updated']).to be_empty
        expect(response_data['data']['deleted']).to be_empty
        expect(response_data['data']['errors']).to be_empty
      end
    end
  end
end
