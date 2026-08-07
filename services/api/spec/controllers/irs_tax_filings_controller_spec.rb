require 'rails_helper'

RSpec.describe IrsTaxFilingsController, type: :controller do
  let(:company) { create(:company) }
  let(:user_profile) { create(:user_profile) }
  let(:tax_form) { create(:tax_form) }
  let!(:irs_tax_filing) { create(:irs_tax_filing, company: company, tax_form: tax_form) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    allow(user_profile).to receive(:super_admin?).and_return(true)
    create(:company_member, company: company, profile: user_profile)
  end

  describe 'GET #index' do
    it 'returns success response' do
      get :index, params: { company_id: company.id }
      expect(response).to have_http_status(:success)
    end

    it 'returns JSON response' do
      get :index, params: { company_id: company.id }
      expect(response.content_type).to include('application/json')
    end
  end
end
