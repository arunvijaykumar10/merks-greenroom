require 'rails_helper'

RSpec.describe PdfController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:company) { create(:company) }
  let(:payee) { create(:payee) }
  let(:valid_params) do
    {
      payee_id: payee.id,
      form_data: {
        'payee_type' => 'employee',
        'first_name' => 'John',
        'last_name' => 'Doe',
        'email' => 'john@example.com',
        'job_start_date' => TEST_DATE,
        'documents' => {
          'w4_form' => {
            'doc_title' => 'W-4 Form',
            'signed_at' => '2025-09-10T05:11:23Z'
          },
          'i9_form' => {
            'doc_title' => 'I-9 Form',
            'signed_at' => nil
          }
        }
      }
    }
  end

  let(:vendor_params) do
    {
      payee_id: payee.id,
      form_data: {
        'payee_type' => 'vendor_contractor',
        'entity_name' => 'Test Vendor',
        'entity_email' => 'vendor@example.com',
        'documents' => {
          'w9_form' => {
            'doc_title' => 'W-9 Form',
            'signed_at' => nil
          }
        }
      }
    }
  end

  describe 'POST #export_payees' do
    let(:payee_ids) { [payee.id] }
    let(:export_params) { { payee_ids: payee_ids } }

    before do
      Current.user_profile = user_profile
      allow(Current).to receive(:company).and_return(company)
      allow(controller).to receive_messages(require_authentication: true, verify_authorized: true)
      allow(controller).to receive(:authorize).with(company, :show?).and_return(true)
    end

    it 'exports multiple payees PDF' do
      post :export_payees, params: export_params
      expect(response.status).to eq(200)
      expect(response.header[CONTENT_TYPE_HEADER]).to include PDF_CONTENT_TYPE
      # Content-Disposition might be "attachment" without specific filename
      expect(response.header[CONTENT_DISPOSITION_HEADER]).to be_present
    end
  end
end
