require 'rails_helper'

RSpec.describe WorkLocationsController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:company) { create(:company) }
  let!(:work_location) { create(:work_location, :with_address) }
  let!(:payee) { create(:payee, work_location: work_location) }

  before do
    Current.user_profile = user_profile
    Current.company = company
    session[:current_company_id] = company.id
    company.update!(work_location_ids: [work_location.id])

    allow(controller).to receive(:policy_scope).with(WorkLocation).and_return(WorkLocation.where(id: work_location.id))
    allow(controller).to receive_messages(require_authentication: true, set_company_context: true,
                                          current_user: user_profile, authorize: true, verify_authorized: true, verify_policy_scoped: true)
  end

  describe 'GET #index' do
    it 'executes without error' do
      expect { get :index, as: :json }.not_to raise_error
    end
  end

  describe 'GET #show' do
    it 'executes without error' do
      expect { get :show, params: { id: work_location.id }, as: :json }.not_to raise_error
    end
  end

  describe 'PATCH #update' do
    let!(:new_work_location) { create(:work_location, :with_address) }

    before do
      company.update!(work_location_ids: [work_location.id, new_work_location.id])

      routes.draw do
        resources :work_locations, only: %i[index update] do
          resources :payees, only: [:update]
        end
      end
    end

    it 'executes update without error when successful' do
      expect do
        patch :update, params: {
          work_location_id: new_work_location.id,
          id: payee.id,
          payee: { work_location_id: new_work_location.id }
        }
      end.not_to raise_error
    end

    it 'executes update without error when failing' do
      allow_any_instance_of(Payee).to receive(:update).and_return(false)
      allow_any_instance_of(Payee).to receive_message_chain(:errors, :full_messages).and_return(['Invalid'])

      expect do
        patch :update, params: {
          work_location_id: new_work_location.id,
          id: payee.id,
          payee: { work_location_id: new_work_location.id }
        }
      end.not_to raise_error
    end
  end
end
