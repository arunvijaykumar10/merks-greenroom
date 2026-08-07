require 'rails_helper'

RSpec.describe CompanyCostCodeConfigsController, type: :controller do
  # Shared contexts for readability
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:employee_role) { create(:access_role, :employee) }
  let(:company) { create(:company, owned_by: user_profile) }
  let!(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }

  let!(:boilerplate_config) do
    CompanyCostCodeConfig.find_or_create_by!(code_type: 'boilerplate', company_id: nil) do |config|
      config.data = [{ 'id' => 1, 'code_number' => 'B001', 'expense_name' => 'Boilerplate Expense' }]
    end
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    # Pundit is tested in policies, so we can skip verification here for success cases
    # and explicitly test authorization failures.
    allow(controller).to receive_messages(authorize: true, verify_authorized: true, verify_policy_scoped: true)
  end

  describe 'GET #show' do
    context ADMIN_CONTEXT do
      context 'when company has a custom config' do
        let!(:custom_config) { create(:company_cost_code_config, company: company, code_type: 'custom') }

        it 'returns the custom config' do
          get :show, params: { company_id: company.id }
          expect(response).to have_http_status(:ok)
          json_response = response.parsed_body
          expect(json_response['id']).to eq(custom_config.id)
        end
      end

      context 'when company does not have a custom config' do
        it 'returns the boilerplate config' do
          get :show, params: { company_id: company.id }
          expect(response).to have_http_status(:ok)
          json_response = response.parsed_body
          expect(json_response['id']).to eq(boilerplate_config.id)
        end
      end
    end

    context EMPLOYEE_CONTEXT do
      before do
        company_member.update(access_role: employee_role)
        allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)
      end

      it DENIES_ACCESS_CONTEXT do
        get :show, params: { company_id: company.id }
        expect(response).to have_http_status(:forbidden)
      end
    end

    context 'with an invalid company_id' do
      it 'returns a not found error' do
        get :show, params: { company_id: 99_999 }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'POST #create' do
    let(:file) do
      tempfile = Tempfile.new(['cost_codes', '.xlsx'])
      tempfile.write('dummy content')
      tempfile.rewind
      Rack::Test::UploadedFile.new(tempfile.path, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    end
    let(:parsed_codes) do
      [{ 'id' => 1, 'code_number' => 'C001', 'code_class' => 'Class1', 'expense_name' => 'Custom Expense',
         'expense_description' => 'Description' }]
    end
    let(:merged_codes) { parsed_codes + boilerplate_config.data }

    before do
      allow(RubyXL::Parser).to receive(:parse).and_return(double('Workbook'))
      allow(CompanyCostCodeConfig).to receive_messages(parse_workbook: parsed_codes,
                                                       merge_with_boilerplate: merged_codes)
    end

    context ADMIN_CONTEXT do
      context 'with a valid file' do
        it 'creates a new custom config if one does not exist' do
          expect do
            post :create, params: { company_id: company.id, file: file }
          end.to change(CompanyCostCodeConfig, :count).by(1)

          expect(response).to have_http_status(:created)
          json_response = response.parsed_body
          expect(json_response['company_id']).to eq(company.id)
          expect(json_response['code_type']).to eq('custom')
          expect(json_response['data']).to eq(merged_codes)
        end

        it 'updates an existing custom config' do
          existing_config = create(:company_cost_code_config, company: company, code_type: 'custom')

          expect do
            post :create, params: { company_id: company.id, file: file }
          end.not_to change(CompanyCostCodeConfig, :count)

          expect(response).to have_http_status(:created)
          existing_config.reload
          expect(existing_config.data).to eq(merged_codes)
        end
      end

      context 'without a file' do
        it 'returns a bad request error' do
          post :create, params: { company_id: company.id }
          expect(response).to have_http_status(:bad_request)
          expect(response.parsed_body['error']).to eq('File is required')
        end
      end

      context 'with a CSV file' do
        let(:csv_file) do
          tempfile = Tempfile.new(['cost_codes', '.csv'])
          tempfile.write("Code Number,Code Class,Expense Name,Expense Description\nC001,Class1,Custom Expense,Description")
          tempfile.rewind
          Rack::Test::UploadedFile.new(tempfile.path, 'text/csv')
        end

        it 'processes CSV file successfully' do
          post :create, params: { company_id: company.id, file: csv_file }
          expect(response).to have_http_status(:created)
          json_response = response.parsed_body
          expect(json_response['code_type']).to eq('custom')
        end
      end

      context 'when file processing fails' do
        before do
          allow(RubyXL::Parser).to receive(:parse).and_raise(StandardError.new('File parsing error'))
        end

        it 'returns an unprocessable entity error' do
          post :create, params: { company_id: company.id, file: file }
          expect(response).to have_http_status(:unprocessable_content)
          expect(response.parsed_body['error']).to include('Failed to update cost codes')
        end
      end
    end

    context EMPLOYEE_CONTEXT do
      before do
        company_member.update(access_role: employee_role)
        allow(controller).to receive(:authorize).and_raise(Pundit::NotAuthorizedError)
      end

      it DENIES_ACCESS_CONTEXT do
        post :create, params: { company_id: company.id, file: file }
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe 'POST #set_boilerplate' do
    before do
      allow(controller).to receive(:mark_stage_status)
    end

    context 'when status is skipped' do
      it 'updates stage to skipped status' do
        post :set_boilerplate, params: { company_id: company.id, status: 'skipped' }

        expect(response).to have_http_status(:ok)
        response_body = response.parsed_body
        expect(response_body['message']).to eq('Status updated successfully')
      end
    end

    context 'when setting boilerplate' do
      it 'sets boilerplate config successfully' do
        post :set_boilerplate, params: { company_id: company.id }

        expect(response).to have_http_status(:ok)
        expect(company.reload.company_cost_code_config).to be_present
      end

      it 'returns error when boilerplate not found' do
        allow(CompanyCostCodeConfig).to receive(:boilerplate).and_return(double(first: nil))

        post :set_boilerplate, params: { company_id: company.id }

        expect(response).to have_http_status(:not_found)
        response_body = response.parsed_body
        expect(response_body['error']).to eq(BOILERPLATE_NOT_FOUND)
      end
    end

    context 'when an exception occurs' do
      it 'returns unprocessable content error' do
        allow(CompanyCostCodeConfig).to receive(:boilerplate).and_raise(StandardError.new('Test error'))

        post :set_boilerplate, params: { company_id: company.id }

        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['error']).to eq('Test error')
      end
    end
  end

  describe 'GET #download_boilerplate' do
    before do
      allow(controller).to receive(:send_data)
    end

    it 'downloads boilerplate successfully' do
      get :download_boilerplate

      expect(response).to have_http_status(:no_content)
    end

    it 'returns error when boilerplate not found' do
      allow(CompanyCostCodeConfig).to receive(:boilerplate).and_return(double(first: nil))

      get :download_boilerplate

      expect(response).to have_http_status(:not_found)
      response_body = response.parsed_body
      expect(response_body['error']).to eq(BOILERPLATE_NOT_FOUND)
    end
  end

  describe 'GET #download_company' do
    before do
      allow(controller).to receive(:send_data)
    end

    it 'downloads company cost codes successfully' do
      create(:company_cost_code_config, company: company, data: [{ 'code' => 'test' }])

      get :download_company, params: { company_id: company.id }

      expect(response).to have_http_status(:no_content)
    end

    it 'returns error when no company config found' do
      get :download_company, params: { company_id: company.id }

      expect(response).to have_http_status(:not_found)
      response_body = response.parsed_body
      expect(response_body['error']).to eq('No company cost codes found')
    end
  end

  describe 'PATCH #update' do
    context 'when status is skipped' do
      it 'updates stage to skipped status' do
        patch :update, params: { company_id: company.id, status: 'skipped' }

        expect(response).to have_http_status(:ok)
        response_body = response.parsed_body
        expect(response_body['message']).to eq('Status updated successfully')
      end
    end

    context 'when status is not skipped' do
      it 'returns invalid update parameters error' do
        patch :update, params: { company_id: company.id, status: 'active' }

        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['error']).to eq('Invalid update parameters')
      end
    end

    context 'when an exception occurs' do
      it 'returns unprocessable content error' do
        allow_any_instance_of(Company).to receive(:onboarding_stages).and_raise(StandardError.new('Update failed'))

        patch :update, params: { company_id: company.id, status: 'skipped' }

        expect(response).to have_http_status(:unprocessable_content)
        response_body = response.parsed_body
        expect(response_body['error']).to eq('Update failed')
      end
    end
  end
end
