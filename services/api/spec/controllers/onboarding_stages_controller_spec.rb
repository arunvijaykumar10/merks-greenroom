require 'rails_helper'

RSpec.describe OnboardingStagesController, type: :controller do
  let(:user_profile) { create(:user_profile, phone_no: '1234567890') }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:stage) do
    OnboardingStage.find_or_create_by(stageable: company, stage_key: 'company_details') do |s|
      s.status = 'pending'
    end
  end

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive_messages(authorize: true, policy_scope: OnboardingStage.all, verify_authorized: true,
                                          verify_policy_scoped: true)
  end

  describe 'GET #index' do
    let(:stages) do
      [
        create(:onboarding_stage, :bank_config, stageable: company),
        create(:onboarding_stage, :payroll_details, stageable: company),
        create(:onboarding_stage, :union_config, stageable: company)
      ]
    end

    before do
      stages
      get :index, params: { company_id: company.id }
    end

    it RETURNS_SUCCESS do
      expect(response).to have_http_status(:success)
    end

    it 'loads the stages for the company' do
      loaded_stages = controller.instance_variable_get(:@stages)
      expect(loaded_stages).to be_present
      company_stages = loaded_stages.where(stageable: company)
      expect(company_stages.count).to be >= 3
      stage_keys = company_stages.pluck(:stage_key)
      expect(stage_keys).to include('bank_config', 'payroll_details', 'union_config')
    end
  end

  describe 'GET #show' do
    before do
      get :show, params: { company_id: company.id, id: stage.id }
    end

    it RETURNS_SUCCESS do
      expect(response).to have_http_status(:success)
    end

    it 'returns the stage' do
      expect(controller.instance_variable_get(:@stage)).to be_present
      expect(response.body).not_to be_empty
      json_response = response.parsed_body
      expect(json_response['stage_key']).to eq(stage.stage_key)
    end
  end

  describe 'PATCH #update' do
    context 'when completing a stage' do
      before do
        patch :update, params: {
          company_id: company.id,
          id: stage.id,
          action_type: 'complete'
        }
      end

      it RETURNS_SUCCESS do
        expect(response).to have_http_status(:success)
      end

      it 'marks stage as completed' do
        stage.reload
        expect(stage.status).to eq('completed')
        expect(stage.updated_by).to eq(user_profile)
      end

      it 'returns success message' do
        json_response = response.parsed_body
        expect(json_response['status']).to eq('success')
        expect(json_response['message']).to eq('Stage marked as completed')
      end
    end

    context 'with invalid action type' do
      before do
        patch :update, params: {
          company_id: company.id,
          id: stage.id,
          action_type: 'invalid'
        }
      end

      it 'returns unprocessable entity' do
        expect(response).to have_http_status(:unprocessable_content)
      end

      it 'returns error message' do
        json_response = response.parsed_body
        expect(json_response['status']).to eq('error')
        expect(json_response['message']).to eq('Invalid action')
      end
    end
  end

  describe 'PATCH #skip' do
    before do
      patch :skip, params: { company_id: company.id, id: stage.id }
    end

    it RETURNS_SUCCESS do
      expect(response).to have_http_status(:success)
    end

    it 'marks stage as skipped' do
      stage.reload
      expect(stage.status).to eq('skipped')
      expect(stage.updated_by).to eq(user_profile)
    end

    it 'returns success message' do
      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
      expect(json_response['message']).to eq('Stage skipped')
    end
  end

  describe 'with payee as stageable' do
    let(:payee) { build_stubbed(:payee, id: 1) }
    let(:payee_stage) { build_stubbed(:onboarding_stage, stageable: payee) }

    before do
      allow(Payee).to receive(:find).with(payee.id.to_s).and_return(payee)
      allow(payee).to receive(:onboarding_stages).and_return(OnboardingStage.none)
      get :index, params: { payee_id: payee.id }
    end

    it 'works with payee as stageable' do
      expect(response).to have_http_status(:success)
      json_response = response.parsed_body
      expect(json_response).to be_an(Array)
    end
  end

  describe 'with invalid stageable' do
    before do
      get :index, params: { company_id: 99_999 }
    end

    it 'returns not found' do
      expect(response).to have_http_status(:not_found)
    end
  end

  describe 'private method coverage' do
    describe 'set_stageable' do
      context 'when neither company_id nor payee_id is provided' do
        it 'renders invalid stageable error' do
          allow(controller).to receive(:params).and_return({})
          allow(controller).to receive(:render)

          controller.send(:set_stageable)

          expect(controller).to have_received(:render).with(
            json: { status: 'error', message: 'Invalid stageable' },
            status: :bad_request
          )
        end
      end
    end

    describe 'set_stage' do
      before do
        controller.instance_variable_set(:@stageable, company)
      end

      context 'when using stage_key parameter' do
        it 'finds existing stage by stage_key' do
          existing_stage = create(:onboarding_stage, stageable: company, stage_key: 'test_stage')
          allow(controller).to receive(:params).and_return({ stage_key: 'test_stage' })
          allow(Rails.logger).to receive(:debug)

          controller.send(:set_stage)

          expect(controller.instance_variable_get(:@stage)).to eq(existing_stage)
          expect(Rails.logger).to have_received(:debug).with(%r{Found/built stage:})
        end

        it 'builds new stage when stage_key not found' do
          allow(controller).to receive(:params).and_return({ stage_key: 'new_stage' })
          allow(Rails.logger).to receive(:debug)

          controller.send(:set_stage)

          stage = controller.instance_variable_get(:@stage)
          expect(stage.stage_key).to eq('new_stage')
          expect(stage.stageable).to eq(company)
          expect(stage).not_to be_persisted
          expect(Rails.logger).to have_received(:debug).with(%r{Found/built stage:})
        end
      end

      context 'when error occurs in set_stage' do
        it 'logs error and re-raises exception' do
          allow(controller).to receive(:params).and_return({ id: '999' })
          allow(Rails.logger).to receive(:error)
          allow(company.onboarding_stages).to receive(:find).and_raise(StandardError.new('Test error'))

          expect do
            controller.send(:set_stage)
          end.to raise_error(StandardError, 'Test error')

          expect(Rails.logger).to have_received(:error).with('Error in set_stage: Test error')
        end
      end
    end
  end
end
