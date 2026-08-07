require 'rails_helper'

RSpec.describe PayeesController, type: :controller do
  JOHN_EMAIL = 'john@example.com'.freeze
  JANE_EMAIL = 'jane@example.com'.freeze
  VENDOR_EMAIL = 'vendor@example.com'.freeze
  VENDOR_FEIN = '12-3456789'.freeze
  SUCCESSFUL_PAYEE_CREATION = 'successful payee creation'.freeze

  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }
  let(:payee) { create(:payee, :employee, payable: company_member) }
  let(:external_payee) { create(:payee, :vendor) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
    allow(controller).to receive_messages(authorize: true, verify_authorized: true, verify_policy_scoped: true,
                                          policy_scope: Payee.all, current_company: company, current_user: user_profile)

    # Mock validation_document.attached? and attach for all payees
    validation_document_mock = double('validation_document')
    allow(validation_document_mock).to receive(:attached?).and_return(false)
    allow(validation_document_mock).to receive(:attach)
    allow_any_instance_of(Payee).to receive(:validation_document).and_return(validation_document_mock)
  end

  describe '#index' do
    context 'when user is authorized' do
      before do
        company_member
        # Create a payee associated with the company
        create(:payee, :employee, payable: company_member)
      end

      it 'returns payees for the company' do
        get :index, params: { company_id: company.id }
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@payees)).to be_present
      end

      it 'finds payees through joins instead of separate queries' do
        expect(Payee).to receive(:includes).and_call_original
        get :index, params: { company_id: company.id }
      end

      context 'with search parameters' do
        let!(:john_payee) do
          create(:payee, :employee,
                 payable: create(:company_member, profile: create(:user_profile, first_name: 'John', last_name: 'Doe', email: JOHN_EMAIL), company: company))
        end
        let!(:jane_payee) do
          create(:payee, :contractor,
                 payable: create(:company_member, profile: create(:user_profile, first_name: 'Jane', last_name: 'Smith', email: JANE_EMAIL), company: company))
        end
        let!(:vendor_payee) do
          create(:payee, :vendor,
                 payable: create(:external_company_member, business_profile: create(:business_profile, company_name: 'Test Corp', email: VENDOR_EMAIL), company: company))
        end

        it 'searches by name' do
          get :index, params: { company_id: company.id, search: 'John' }
          expect(response).to have_http_status(:ok)
        end

        it 'searches by email' do
          get :index, params: { company_id: company.id, search: JANE_EMAIL }
          expect(response).to have_http_status(:ok)
        end

        it 'searches by payee type' do
          get :index, params: { company_id: company.id, search: 'contractor' }
          expect(response).to have_http_status(:ok)
        end

        it 'searches by business name' do
          get :index, params: { company_id: company.id, search: 'Test Corp' }
          expect(response).to have_http_status(:ok)
        end
      end

      context 'with pagination parameters' do
        it 'paginates results' do
          get :index, params: { company_id: company.id, page: 1, limit: 10 }
          expect(response).to have_http_status(:ok)
          expect(controller.instance_variable_get(:@pagy)).to be_present
        end
      end

      context 'with filter parameters' do
        it 'filters by payee type' do
          get :index, params: { company_id: company.id, payee_type: 'employee' }
          expect(response).to have_http_status(:ok)
        end

        it 'filters by onboarded status' do
          get :index, params: { company_id: company.id, onboarded: 'true' }
          expect(response).to have_http_status(:ok)
        end
      end
    end

    context 'when company not found' do
      it 'returns not found error' do
        get :index, params: { company_id: 999_999 }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body[MESSAGE]).to eq('Company not found')
      end
    end
  end

  describe '#show' do
    before do
      allow(controller).to receive(:find_company_scoped_payee).and_return(payee)
    end

    context 'when payee exists' do
      it 'returns the payee' do
        get :show, params: { id: payee.id, company_id: company.id }
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
      end
    end

    context 'when payee not found' do
      it 'returns not found error' do
        allow(controller).to receive(:find_company_scoped_payee).and_raise(ActiveRecord::RecordNotFound)
        get :show, params: { id: 999_999, company_id: company.id }
        expect(response).to have_http_status(:not_found)
        expect(response.parsed_body['message']).to eq('Payee not found')
      end

      context 'when payee is employee' do
        let(:employee_payee) { create(:payee, :employee, payable: company_member) }
        let(:engagement) { create(:internal_payee_engagement, payee: employee_payee) }

        before do
          engagement
          allow(controller).to receive(:find_company_scoped_payee).and_return(employee_payee)
        end

        it 'loads engagement for employee payees' do
          get :show, params: { id: employee_payee.id, company_id: company.id }
          expect(controller.instance_variable_get(:@engagement)).to eq(engagement)
        end
      end

      context 'when payee is not employee' do
        it 'does not load engagement' do
          allow(payee).to receive_messages(employee?: false, loanout?: false)
          get :show, params: { id: payee.id, company_id: company.id }
          expect(controller.instance_variable_get(:@engagement)).to be_nil
        end
      end
    end
  end

  describe '#create' do
    let(:base_params) { { company_id: company.id, payable: { access_role_id: admin_role.id } } }
    let(:valid_employee_params) do
      base_params.merge(
        payee: { payee_type: 'employee', job_start_date: Date.current,
                 i9_data: { employee_name: 'John Doe', document: fixture_file_upload(TEST_PDF, PDF_CONTENT_TYPE) } },
        payable: base_params[:payable].merge(profile: { first_name: 'John', last_name: 'Doe', email: JOHN_EMAIL })
      )
    end

    before do
      company_member
      allow(Address).to receive(:create!).and_return(true)
    end

    shared_examples SUCCESSFUL_PAYEE_CREATION do |payee_type|
      it "creates #{payee_type} payee successfully" do
        post :create, params: params
        expect(response).to have_http_status(:created)
        expect(controller.instance_variable_get(:@payee)).to be_persisted
        expect(controller.instance_variable_get(:@payee).payee_type).to eq(payee_type)
      end
    end

    context 'with valid employee params' do
      let(:params) { valid_employee_params }

      it_behaves_like SUCCESSFUL_PAYEE_CREATION, 'employee'

      it 'attaches I9 document when provided' do
        post :create, params: params
      end

      it 'checks and updates onboarded status' do
        allow_any_instance_of(Payee).to receive(:onboarding_complete?).and_return(true)
        allow(PayeeOnboardingJob).to receive(:perform_later)
        post :create, params: params
        expect(PayeeOnboardingJob).to have_received(:perform_later)
      end
    end

    context 'with contractor payee_type' do
      let(:params) do
        base_params.merge(payee: { payee_type: 'contractor' },
                          payable: base_params[:payable].merge(profile: { first_name: 'Jane',
                                                                          last_name: 'Smith', email: 'jane@example.com' }))
      end

      it_behaves_like SUCCESSFUL_PAYEE_CREATION, 'contractor'
    end

    context 'with valid vendor params' do
      let(:params) do
        base_params.merge(payee: { payee_type: 'vendor' },
                          payable: { business_profile: { company_name: VENDOR_CORP, fein: VENDOR_FEIN,
                                                         email: VENDOR_EMAIL } })
      end

      it_behaves_like SUCCESSFUL_PAYEE_CREATION, 'vendor'
    end

    context 'with loanout and user profile' do
      let(:params) do
        base_params.merge(payee: { payee_type: 'loanout' },
                          payable: { business_profile: { company_name: 'Loanout Corp', fein: '98-7654321', email: 'loanout@example.com' },
                                     user_profile: { first_name: 'Actor', last_name: 'Name',
                                                     email: 'actor@example.com' } })
      end

      it_behaves_like SUCCESSFUL_PAYEE_CREATION, 'loanout'
    end

    context 'with invalid params' do
      before do
        allow_any_instance_of(Payee).to receive(:save).and_return(false)
        allow_any_instance_of(Payee).to receive_message_chain(:errors, :full_messages).and_return(['Error message'])
      end

      it 'returns error when payee creation fails' do
        post :create, params: valid_employee_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['message']).to eq('Failed to create payee')
      end
    end

    context 'with validation errors' do
      it 'returns error for invalid payee_type' do
        invalid_params = valid_employee_params.deep_dup
        invalid_params[:payee][:payee_type] = 'invalid_type'
        post :create, params: invalid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['message']).to eq('Invalid payee_type: invalid_type')
      end

      %w[vendor contractor].each do |payee_type|
        it "returns error when neither profile nor business_profile provided for #{payee_type}" do
          invalid_params = { company_id: company.id, payee: { payee_type: payee_type },
                             payable: { access_role_id: admin_role.id } }
          post :create, params: invalid_params
          expect(response).to have_http_status(:unprocessable_content)
          expect(response.parsed_body['message']).to eq("Either profile or business_profile must be provided for #{payee_type}")
        end
      end
    end
  end

  describe '#update' do
    let(:valid_update_params) { { id: payee.id, payee: { job_start_date: Date.current + 1.day } } }

    context 'with valid params' do
      it 'updates payee successfully' do
        put :update, params: valid_update_params
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
      end
    end

    context 'with invalid params' do
      it 'returns error when payee update fails' do
        failing_payee = create(:payee, :employee, payable: company_member)
        allow(controller).to receive(:find_company_scoped_payee).and_return(failing_payee)
        allow(failing_payee).to receive(:update).and_return(false)
        allow(failing_payee).to receive_message_chain(:errors, :full_messages).and_return(['Error message'])
        put :update, params: { id: failing_payee.id, payee: { job_start_date: Date.current } }
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['message']).to eq('Failed to update payee')
      end
    end

    context 'with payable updates' do
      it 'updates payable successfully' do
        put :update, params: { id: payee.id, payable: { access_role_id: admin_role.id } }
        expect(response).to have_http_status(:ok)
      end
    end
  end

  describe '#send_manual_onboarding_complete' do
    before do
      allow(controller).to receive(:find_company_scoped_payee).and_return(payee)
    end

    context 'when email can be sent' do
      it 'sends manual onboarding complete notification' do
        allow(payee).to receive(:send_manual_onboarding_complete).and_return(true)
        post :send_manual_onboarding_complete, params: { id: payee.id, company_id: company.id }
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['message']).to eq('Manual onboarding completion notification sent')
      end

      it 'passes attachments and cc_emails to payee method' do
        expect(payee).to receive(:send_manual_onboarding_complete)
          .with(attachments: ['attachment1'], cc_emails: [CC_EMAIL])
          .and_return(true)
        post :send_manual_onboarding_complete, params: {
          id: payee.id,
          company_id: company.id,
          attachments: ['attachment1'],
          cc_emails: [CC_EMAIL]
        }
      end
    end

    context 'when email cannot be sent' do
      it 'returns error when payee method returns false' do
        allow(payee).to receive(:send_manual_onboarding_complete).and_return(false)
        post :send_manual_onboarding_complete, params: { id: payee.id, company_id: company.id }
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['error']).to eq('Unable to send email')
      end
    end
  end

  describe '#send_custom_message' do
    let(:valid_message_params) do
      {
        id: payee.id,
        subject: 'Test Subject',
        message: 'Test Message'
      }
    end

    before do
      allow(controller).to receive(:find_company_scoped_payee).and_return(payee)
    end

    context 'when message is sent successfully' do
      it 'sends custom message' do
        allow(payee).to receive(:send_custom_message).and_return(true)
        allow(controller).to receive(:process_attachments).and_return([])
        post :send_custom_message, params: valid_message_params
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['message']).to eq('Custom message sent successfully')
      end

      it 'processes attachments and passes all params' do
        processed_attachments = [{ filename: TEST_PDF, content: 'data' }]
        expect(controller).to receive(:process_attachments).with(['attachment1']).and_return(processed_attachments)
        expect(payee).to receive(:send_custom_message)
          .with(
            subject: 'Test Subject',
            message: 'Test Message',
            attachments: processed_attachments,
            cc_emails: [CC_EMAIL]
          )
          .and_return(true)
        post :send_custom_message, params: valid_message_params.merge(
          attachments: ['attachment1'],
          cc_emails: [CC_EMAIL]
        )
      end
    end

    context 'when subject is blank' do
      it RETURNS_ERROR do
        post :send_custom_message, params: { id: payee.id, subject: '', message: 'Test' }
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['error']).to eq('Subject is required')
      end
    end

    context 'when message is blank' do
      it RETURNS_ERROR do
        post :send_custom_message, params: { id: payee.id, subject: 'Test', message: '' }
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['error']).to eq('Message is required')
      end
    end

    context 'when payee method returns false' do
      it RETURNS_ERROR do
        allow(payee).to receive(:send_custom_message).and_return(false)
        allow(controller).to receive(:process_attachments).and_return([])
        post :send_custom_message, params: valid_message_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['error']).to eq('Unable to send custom message')
      end
    end
  end

  describe '#process_attachments' do
    def mock_blob(signed_id, filename, content_type, content)
      blob = double('blob')
      allow(blob).to receive_messages(filename: double(to_s: filename), content_type: content_type,
                                      service: double(download: content), key: "key#{signed_id}")
      allow(ActiveStorage::Blob).to receive(:find_signed).with(signed_id).and_return(blob)
      blob
    end

    it 'returns empty array when attachments are blank' do
      expect(controller.send(:process_attachments, nil)).to eq([])
    end

    it 'processes valid attachment URLs' do
      mock_blob('signed_id_123', TEST_PDF, PDF_CONTENT_TYPE, 'content')
      attachment_url = '/rails/active_storage/blobs/redirect/signed_id_123/test.pdf'

      result = controller.send(:process_attachments, [attachment_url])
      expect(result).to eq([{ filename: TEST_PDF, content: 'content', content_type: PDF_CONTENT_TYPE }])
    end

    it 'skips invalid attachments' do
      result = controller.send(:process_attachments, ['invalid_url'])
      expect(result).to eq([])
    end
  end

  describe 'private methods' do
    describe '#set_company' do
      it 'sets company from params' do
        get :index, params: { company_id: company.id }
        expect(controller.instance_variable_get(:@company)).to eq(company)
      end

      it 'handles company not found' do
        get :index, params: { company_id: 999_999 }
        expect(response).to have_http_status(:not_found)
      end
    end

    describe '#set_payee' do
      it 'sets payee from params' do
        allow(controller).to receive(:find_company_scoped_payee).and_return(payee)
        get :show, params: { id: payee.id, company_id: company.id }
        expect(controller.instance_variable_get(:@payee)).to eq(payee)
      end
    end

    describe '#payee_params' do
      it 'clears i9_data for vendor payee_type' do
        controller.params = ActionController::Parameters.new({
                                                               payee: {
                                                                 payee_type: 'vendor',
                                                                 i9_data: { document: 'test' }
                                                               }
                                                             })
        params = controller.send(:payee_params)
        expect(params[:i9_data]).to be_empty
      end

      it 'clears i9_data for contractor payee_type' do
        controller.params = ActionController::Parameters.new({
                                                               payee: {
                                                                 payee_type: 'contractor',
                                                                 i9_data: { document: 'test' }
                                                               }
                                                             })
        params = controller.send(:payee_params)
        expect(params[:i9_data]).to be_empty
      end

      it 'clears i9_data for loanout payee_type' do
        controller.params = ActionController::Parameters.new({
                                                               payee: {
                                                                 payee_type: 'loanout',
                                                                 i9_data: { document: 'test' }
                                                               }
                                                             })
        params = controller.send(:payee_params)
        expect(params[:i9_data]).to be_empty
      end

      it 'keeps i9_data for employee payee_type' do
        controller.params = ActionController::Parameters.new({
                                                               payee: {
                                                                 payee_type: 'employee',
                                                                 i9_data: { document: 'test' }
                                                               }
                                                             })
        params = controller.send(:payee_params)
        expect(params[:i9_data]['document']).to eq('test')
      end

      it 'does not clear i9_data when payee_type is not present' do
        controller.params = ActionController::Parameters.new({
                                                               payee: {
                                                                 i9_data: { document: 'test' }
                                                               }
                                                             })
        params = controller.send(:payee_params)
        expect(params[:i9_data]['document']).to eq('test')
      end
    end

    describe '#attach_i9_document' do
      it 'returns early when i9_data not present' do
        controller.params = ActionController::Parameters.new({ payee: {} })
        expect(payee).not_to receive(:validation_document)
        controller.send(:attach_i9_document, payee)
      end

      it 'returns early when document not present in i9_data' do
        controller.params = ActionController::Parameters.new({ payee: { i9_data: {} } })
        expect(payee).not_to receive(:validation_document)
        controller.send(:attach_i9_document, payee)
      end

      it 'attaches document when present' do
        controller.params = ActionController::Parameters.new({
                                                               payee: { i9_data: { document: 'test_document' } }
                                                             })
        expect(payee).to receive_message_chain(:validation_document, :attach).with('test_document')
        controller.send(:attach_i9_document, payee)
      end
    end

    describe '#validate_email_conflict' do
      let(:member_profile) { create(:user_profile, email: 'member@example.com') }
      let(:member) { create(:company_member, profile: member_profile, company: company, access_role: admin_role) }

      before do
        controller.instance_variable_set(:@company, company)
        member
      end

      it 'returns early when email is blank' do
        expect { controller.send(:validate_email_conflict, nil) }.not_to raise_error
        expect { controller.send(:validate_email_conflict, '') }.not_to raise_error
      end

      it 'raises ArgumentError when email matches existing member email' do
        expect { controller.send(:validate_email_conflict, 'member@example.com') }
          .to raise_error(ArgumentError, 'Email is already associated with payee')
      end

      it 'does not raise error when email does not match existing emails' do
        expect { controller.send(:validate_email_conflict, 'user@example.com') }.not_to raise_error
      end
    end

    describe '#validate_representative_email_conflict' do
      let(:engagement) { create(:internal_payee_engagement, payee: payee) }
      let(:representative) do
        create(:representative, internal_payee_engagement: engagement, email: 'rep@example.com',
                                payee: create(:payee, :vendor))
      end

      before { representative }

      it 'returns nil when email is blank' do
        result = controller.send(:validate_representative_email_conflict, payee, nil)
        expect(result).to be_nil
        result = controller.send(:validate_representative_email_conflict, payee, '')
        expect(result).to be_nil
      end

      it 'returns nil when engagement does not exist' do
        payee_without_engagement = create(:payee, :vendor)
        result = controller.send(:validate_representative_email_conflict, payee_without_engagement, 'test@example.com')
        expect(result).to be_nil
      end

      it 'raises ArgumentError when email matches representative email' do
        expect { controller.send(:validate_representative_email_conflict, payee, 'rep@example.com') }
          .to raise_error(ArgumentError, "Email cannot be the same as representative's email")
      end

      it 'returns nil when email does not match any representative email' do
        result = controller.send(:validate_representative_email_conflict, payee, 'different@example.com')
        expect(result).to be_nil
      end
    end
  end
end
