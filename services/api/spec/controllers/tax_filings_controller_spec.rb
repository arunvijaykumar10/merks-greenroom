require 'rails_helper'

RSpec.describe TaxFilingsController, type: :controller do
  let(:company) { create(:company) }
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
  end

  describe 'GET #index' do
    let!(:tax_filing) { create(:tax_filing, company: company) }

    it 'returns tax filings for the company' do
      get :index, params: { company_id: company.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'GET #show' do
    let(:tax_filing) { create(:tax_filing, company: company) }

    it 'returns the tax filing' do
      get :show, params: { company_id: company.id, id: tax_filing.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'POST #upsert' do
    context 'creating new tax filings' do
      let(:valid_params) do
        {
          company_id: company.id,
          tax_filings: [
            { filing_type: 'Q1', due_at: '2024-04-15T17:00:00' },
            { filing_type: 'Q2', due_at: '2024-06-15T17:00:00' }
          ]
        }
      end

      it 'creates tax filings successfully' do
        expect do
          post :upsert, params: valid_params
        end.to change(TaxFiling, :count).by(2)

        expect(response).to have_http_status(:ok)
      end
    end

    context 'updating existing tax filings' do
      let!(:tax_filing) { create(:tax_filing, company: company, filing_type: 'Q1') }
      let(:update_params) do
        {
          company_id: company.id,
          tax_filings: [
            { id: tax_filing.id, filing_type: 'Q1', due_at: '2024-04-14T17:00:00' }
          ]
        }
      end

      it 'updates tax filings successfully' do
        post :upsert, params: update_params
        expect(response).to have_http_status(:ok)
        expect(tax_filing.reload.due_at).to eq(DateTime.parse('2024-04-14T17:00:00'))
      end
    end

    context 'with invalid params' do
      let(:invalid_params) do
        {
          company_id: company.id,
          tax_filings: [
            { filing_type: 'INVALID', due_at: '2024-04-15T17:00:00' }
          ]
        }
      end

      it 'returns errors' do
        post :upsert, params: invalid_params
        expect(response).to have_http_status(:unprocessable_entity)
      end
    end
  end

  describe 'PATCH #upsert' do
    let!(:tax_filing) { create(:tax_filing, company: company) }
    let(:update_params) do
      {
        company_id: company.id,
        tax_filings: [
          { id: tax_filing.id, filing_type: 'Q2', due_at: '2024-06-14T17:00:00' }
        ]
      }
    end

    it 'updates tax filings via PATCH' do
      patch :upsert, params: update_params
      expect(response).to have_http_status(:ok)
      expect(tax_filing.reload.filing_type).to eq('Q2')
    end
  end

  describe 'DELETE #destroy' do
    let!(:tax_filing) { create(:tax_filing, company: company) }

    it 'deletes the tax filing' do
      expect(TaxFiling.exists?(tax_filing.id)).to be true

      delete :destroy, params: { company_id: company.id, id: tax_filing.id }

      expect(response).to have_http_status(:no_content)
      expect(TaxFiling.exists?(tax_filing.id)).to be false
    end
  end
end
