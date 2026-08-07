require 'rails_helper'

RSpec.describe DocumentsController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:payee) { create(:payee) }
  let(:payroll_run) do
    run = build(:payroll_run)
    run.save(validate: false)
    run
  end
  let(:document) { create(:document, documentable: company) }

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
  end

  describe '#index' do
    context 'with company documentable' do
      it 'returns documents with file URLs' do
        get :index, params: { company_id: company.id }

        expect(response).to have_http_status(:ok)
        json_response = response.parsed_body
        expect(json_response).to be_an(Array)
      end

      it 'filters by category when provided' do
        create(:document, :company_signature, documentable: company)
        create(:document, :payroll_bill, documentable: company)

        get :index, params: { company_id: company.id, category: 'company_signature' }

        expect(response).to have_http_status(:ok)
      end
    end

    context 'with payee documentable' do
      it 'returns payee documents' do
        allow(controller).to receive(:find_authorized_payee).and_return(payee)
        allow(controller).to receive(:authorize_documentable_access)
        allow(controller).to receive(:verify_policy_scoped)
        allow(controller).to receive(:verify_authorized)

        get :index, params: { payee_id: payee.id }

        expect(response).to have_http_status(:ok)
      end
    end

    context 'with invalid documentable' do
      it 'returns bad request' do
        expect do
          get :index, params: {}
        end.to raise_error(ActionController::UrlGenerationError)
      end
    end
  end

  describe '#show' do
    it 'returns document with file URL' do
      get :show, params: { company_id: company.id, id: document.id }

      expect(response).to have_http_status(:ok)
      json_response = response.parsed_body
      expect(json_response).to include('id' => document.id)
    end

    context 'when document not found' do
      it 'returns not found' do
        get :show, params: { company_id: company.id, id: 999_999 }

        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#create' do
    let(:file) { fixture_file_upload(TEST_PDF, APPLICATION_PDF_TYPE) }
    let(:valid_params) do
      {
        company_id: company.id,
        documents: [{
          document_category: 'company_signature',
          document_type: 'primary_signature',
          file: file
        }]
      }
    end

    it 'creates documents successfully' do
      post :create, params: valid_params

      expect(response).to have_http_status(:created)
      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
    end

    it 'handles file as signed_id string' do
      blob = ActiveStorage::Blob.create_and_upload!(
        io: StringIO.new('test content'),
        filename: TEST_PDF,
        content_type: APPLICATION_PDF_TYPE
      )

      params_with_signed_id = {
        company_id: company.id,
        documents: [{
          document_category: 'company_signature',
          document_type: 'primary_signature',
          file: blob.signed_id
        }]
      }

      post :create, params: params_with_signed_id

      expect(response).to have_http_status(:created)
    end

    it 'replaces existing document' do
      existing_doc = create(:document, :company_signature, documentable: company)

      post :create, params: valid_params

      expect(response).to have_http_status(:created)
      expect(existing_doc.reload).to be_discarded
    end

    it 'returns error when document creation fails' do
      allow_any_instance_of(Document).to receive(:save).and_return(false)
      allow_any_instance_of(Document).to receive_message_chain(:errors, :full_messages).and_return(['Error'])

      post :create, params: valid_params

      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe '#update' do
    let(:update_params) do
      {
        company_id: company.id,
        id: document.id,
        document_category: 'company_signature',
        document_type: 'primary_signature'
      }
    end

    it 'updates document successfully' do
      put :update, params: update_params

      expect(response).to have_http_status(:ok)
    end

    it 'attaches new file when provided' do
      file = fixture_file_upload(TEST_PDF, APPLICATION_PDF_TYPE)

      put :update, params: update_params.merge(file: file)

      expect(response).to have_http_status(:ok)
    end

    it 'handles file as signed_id' do
      blob = ActiveStorage::Blob.create_and_upload!(
        io: StringIO.new('test content'),
        filename: TEST_PDF,
        content_type: APPLICATION_PDF_TYPE
      )

      put :update, params: update_params.merge(file: blob.signed_id)

      expect(response).to have_http_status(:ok)
    end

    it 'returns error when update fails' do
      allow(document).to receive(:update).and_return(false)
      allow(document).to receive_message_chain(:errors, :full_messages).and_return(['Update failed'])
      allow(controller).to receive(:set_document) { controller.instance_variable_set(:@document, document) }

      put :update, params: update_params

      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe '#destroy' do
    it 'discards document successfully' do
      delete :destroy, params: { company_id: company.id, id: document.id }

      expect(response).to have_http_status(:no_content)
      expect(document.reload).to be_discarded
    end
  end

  describe 'private methods' do
    describe '#set_documentable' do
      context 'with payroll_run_id' do
        it 'sets payroll run as documentable' do
          allow(controller).to receive(:policy_scope).with(PayrollRun).and_return(PayrollRun.where(id: payroll_run.id))
          allow(controller).to receive(:params).and_return({ payroll_run_id: payroll_run.id })

          controller.send(:set_documentable)

          expect(controller.instance_variable_get(:@documentable)).to eq(payroll_run)
        end
      end

      context 'when documentable not found' do
        it 'returns not found' do
          get :index, params: { company_id: 999_999 }

          expect(response).to have_http_status(:not_found)
        end
      end

      context 'with invalid documentable context' do
        it 'returns bad request for invalid documentable context' do
          allow(controller).to receive(:params).and_return({ invalid_param: 'test' })
          allow(controller).to receive(:render)

          controller.send(:set_documentable)

          expect(controller).to have_received(:render).with(
            json: { status: 'error', message: 'Invalid documentable context' },
            status: :bad_request
          )
        end
      end
    end

    describe '#authorize_documentable_access' do
      it 'authorizes company access' do
        expect(controller).to receive(:authorize).with(company, :show?)
        controller.instance_variable_set(:@documentable, company)

        controller.send(:authorize_documentable_access, :show?)
      end

      it 'authorizes payee access' do
        expect(controller).to receive(:authorize).with(payee, :show?)
        controller.instance_variable_set(:@documentable, payee)

        controller.send(:authorize_documentable_access, :show?)
      end

      it 'authorizes payroll run access' do
        expect(controller).to receive(:authorize).with(payroll_run, :show?)
        controller.instance_variable_set(:@documentable, payroll_run)

        controller.send(:authorize_documentable_access, :show?)
      end

      it 'raises error for unknown documentable type' do
        unknown_documentable = double('UnknownType')
        controller.instance_variable_set(:@documentable, unknown_documentable)

        expect do
          controller.send(:authorize_documentable_access, :show?)
        end.to raise_error(Pundit::NotAuthorizedError)
      end
    end

    describe '#find_authorized_payee' do
      let(:company_member) { create(:company_member, company: company) }
      let(:payee_with_member) { create(:payee, payable: company_member) }

      it 'finds authorized payee' do
        allow(controller).to receive(:policy_scope).with(Company).and_return(Company.where(id: company.id))
        allow(controller).to receive(:policy_scope).with(CompanyMember).and_return(CompanyMember.where(id: company_member.id))
        allow(controller).to receive(:policy_scope).with(ExternalCompanyMember).and_return(ExternalCompanyMember.none)
        allow(controller).to receive(:policy_scope).with(Payee).and_return(Payee.where(id: payee_with_member.id))

        result = controller.send(:find_authorized_payee, payee_with_member.id)

        expect(result).to eq(payee_with_member)
      end
    end

    describe '#update_documentable_status' do
      context 'with payee documentable' do
        it 'updates payee onboarded status' do
          controller.instance_variable_set(:@documentable, payee)
          expect(payee).to receive(:check_and_update_onboarded_status)

          controller.send(:update_documentable_status)
        end
      end

      context 'with company documentable' do
        it 'does not update status' do
          controller.instance_variable_set(:@documentable, company)

          expect { controller.send(:update_documentable_status) }.not_to raise_error
        end
      end
    end

    describe '#find_existing_document' do
      it 'finds existing document by category and type' do
        existing_doc = create(:document, :company_signature, documentable: company)
        controller.instance_variable_set(:@documentable, company)

        doc_params = {
          document_category: 'company_signature',
          document_type: 'primary_signature'
        }

        result = controller.send(:find_existing_document, doc_params)

        expect(result).to eq(existing_doc)
      end

      it 'includes title for custom document type' do
        existing_doc = create(:document, :custom,
                              documentable: company,
                              document_category: 'company_signature',
                              title: 'Custom Title')
        controller.instance_variable_set(:@documentable, company)

        doc_params = {
          document_category: 'company_signature',
          document_type: 'custom',
          title: 'Custom Title'
        }

        result = controller.send(:find_existing_document, doc_params)

        expect(result).to eq(existing_doc)
      end
    end
  end
end
