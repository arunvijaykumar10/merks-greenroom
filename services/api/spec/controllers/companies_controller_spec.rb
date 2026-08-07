# spec/controllers/companies_controller_spec.rb

require 'rails_helper'

RSpec.describe CompaniesController, type: :controller do
  let(:user_profile) { create(:user_profile, active: true) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:employee_role) { create(:access_role, role_type: 'employee') }
  let(:company) { create(:company, owned_by: user_profile) }
  let(:company_member) { create(:company_member, profile: user_profile, company: company, access_role: admin_role) }

  before do
    allow(Current).to receive_messages(user_profile: user_profile, company: company)
  end

  describe '#index' do
    context WHEN_USER_IS_SUPER_ADMIN do
      before do
        user_profile.update(super_admin: true)
      end

      it 'uses policy_scope, authorizes Company and renders index' do
        get :index
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@companies)).to be_present
      end

      it 'filters companies by name using ransack' do
        matching_company = create(:company, name: 'UniqueCompanyName', owned_by: user_profile)
        non_matching_company = create(:company, name: 'OtherCompany', owned_by: user_profile)

        get :index, params: { q: { name_cont: 'UniqueCompanyName' } }

        companies = controller.instance_variable_get(:@companies)
        expect(companies).to include(matching_company)
        expect(companies).not_to include(non_matching_company)
      end

      it 'filters companies by company_type using ransack' do
        llc_company = create(:company, company_type: 'LLC', owned_by: user_profile)
        corp_company = create(:company, company_type: 'Corporation', owned_by: user_profile)

        get :index, params: { q: { company_type_eq: 'LLC' } }

        companies = controller.instance_variable_get(:@companies)
        expect(companies).to include(llc_company)
        expect(companies).not_to include(corp_company)
      end

      it 'filters companies by status when status param is present and not "all"' do
        approved_company = create(:company, owned_by: user_profile)
        submitted_company = create(:company, owned_by: user_profile)
        create(:company_review, company: approved_company, status: 'approved')
        create(:company_review, company: submitted_company, status: 'submitted')

        get :index, params: { status: 'approved' }

        companies = controller.instance_variable_get(:@companies)
        expect(companies).to include(approved_company)
        expect(companies).not_to include(submitted_company)
      end

      it 'handles combined name and company_type search with OR logic' do
        matching_company = create(:company, name: 'TestCorp', company_type: 'LLC', owned_by: user_profile)
        create(:company, name: 'OtherCorp', company_type: 'Corporation', owned_by: user_profile)

        get :index, params: { q: { name_cont: 'TestCorp', company_type_cont: 'LLC' } }

        companies = controller.instance_variable_get(:@companies)
        expect(companies).to include(matching_company)
      end
    end
  end

  describe 'private methods' do
    it 'parse_date returns nil for blank input' do
      result = controller.send(:parse_date, '')
      expect(result).to be_nil
    end

    it 'parse_date returns nil for nil input' do
      result = controller.send(:parse_date, nil)
      expect(result).to be_nil
    end

    it 'parse_date parses valid date string' do
      result = controller.send(:parse_date, '2023-12-25')
      expect(result).to eq(Date.new(2023, 12, 25))
    end

    it 'parse_date returns nil for invalid date format' do
      result = controller.send(:parse_date, 'invalid-date')
      expect(result).to be_nil
    end
  end

  describe '#create' do
    context 'when user can create companies' do
      let(:tenant) { create(:tenant) }
      let(:role) { create(:access_role, :admin) }

      before do
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(tenant)
        allow(AccessRole).to receive(:find_by).and_return(role)
        allow(controller).to receive_messages(authorize: true, verify_authorized: true)
      end

      it 'creates company successfully and renders show' do
        create_params = {
          company: { name: 'New Company', company_type: 'LLC' },
          role: { id: role.id }
        }

        post :create, params: create_params
        expect(response).to have_http_status(:ok)
      end

      it 'sets errors and renders error view when create fails' do
        allow_any_instance_of(Company).to receive(:save).and_return(false)
        allow_any_instance_of(Company).to receive_message_chain(:errors,
                                                                :full_messages).and_return([NAME_BLANK_ERROR])

        create_params = {
          company: { name: '' },
          role: { id: role.id }
        }
        post :create, params: create_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq([NAME_BLANK_ERROR])
      end
    end
  end

  describe '#show' do
    context WHEN_USER_NOT_COMPANY_MEMBER do
      before do
        allow(Current).to receive(:company).and_return(nil)
      end

      it DENIES_ACCESS do
        get :show, params: { id: company.id }
        expect(response).to have_http_status(:found)
      end
    end
  end

  describe '#update' do
    let(:valid_params) do
      {
        id: company.id,
        company: {
          name: 'Updated Company Name',
          phone: '123-456-7890'
        }
      }
    end

    context WHEN_USER_IS_ADMIN do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'sets errors and renders error view when update fails' do
        allow_any_instance_of(Company).to receive(:update).and_return(false)
        allow_any_instance_of(Company).to receive_message_chain(:errors,
                                                                :full_messages).and_return([NAME_BLANK_ERROR])

        put :update, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq([NAME_BLANK_ERROR])
      end

      it 'handles primary signature upload' do
        signature_file = fixture_file_upload(TEST_SIGNATURE_PATH, IMAGE_PNG_TYPE)
        params_with_signature = valid_params.deep_merge(
          company: { signature: signature_file }
        )

        expect do
          put :update, params: params_with_signature
        end.to(change { company.documents.company_signatures.where(document_type: 'primary_signature').count })

        expect(response).to have_http_status(:ok)
      end

      it 'handles secondary signature upload' do
        signature_file = fixture_file_upload(TEST_SIGNATURE_PATH, IMAGE_PNG_TYPE)
        params_with_signature = valid_params.deep_merge(
          company: { secondary_signature: signature_file }
        )

        expect do
          put :update, params: params_with_signature
        end.to(change { company.documents.company_signatures.where(document_type: 'secondary_signature').count })

        expect(response).to have_http_status(:ok)
      end

      it 'replaces existing primary signature' do
        existing_doc = company.documents.new(
          document_category: 'company_signature',
          document_type: 'primary_signature',
          uploaded_by: user_profile
        )
        existing_doc.file.attach(fixture_file_upload(TEST_SIGNATURE_PATH, IMAGE_PNG_TYPE))
        existing_doc.save!

        signature_file = fixture_file_upload(TEST_SIGNATURE_PATH, IMAGE_PNG_TYPE)
        params_with_signature = valid_params.deep_merge(
          company: { signature: signature_file }
        )

        put :update, params: params_with_signature

        expect(Document).not_to exist(existing_doc.id)
        expect(company.documents.company_signatures.where(document_type: 'primary_signature').count).to eq(1)
      end
    end

    context WHEN_USER_IS_EMPLOYEE do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: employee_role)
      end

      it DENIES_ACCESS do
        put :update, params: valid_params
        expect(response).to have_http_status(:forbidden)
      end
    end
  end

  describe '#submit_for_review' do
    context WHEN_USER_IS_ADMIN do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'authorizes company and renders json response when successful' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(true)
        post :submit_for_review, params: { id: company.id }

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body['status']).to eq('success')
        expect(response.parsed_body['message']).to eq('Company submitted for review')
      end

      it 'renders error when validation fails' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(false)
        allow(company).to receive_message_chain(:errors, :full_messages).and_return(['Signature must be present'])

        post :submit_for_review, params: { id: company.id }

        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq(['Signature must be present'])
      end

      it 'renders error when company is already submitted' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(false)
        allow(company).to receive_message_chain(:errors, :full_messages).and_return([COMPANY_SUBMITTED_ERROR])

        post :submit_for_review, params: { id: company.id }

        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq([COMPANY_SUBMITTED_ERROR])
      end

      it 'renders error when company is already approved' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(false)
        allow(company).to receive_message_chain(:errors, :full_messages).and_return([COMPANY_APPROVED_ERROR])

        post :submit_for_review, params: { id: company.id }

        expect(response).to have_http_status(:unprocessable_content)
        expect(controller.instance_variable_get(:@errors)).to eq([COMPANY_APPROVED_ERROR])
      end
    end

    context WHEN_USER_IS_EMPLOYEE do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: employee_role)
      end

      it 'denies access to submit for review' do
        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:forbidden)
      end
    end

    context WHEN_USER_NOT_COMPANY_MEMBER do
      it 'raises RecordNotFound when user is not company member' do
        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe '#review_status' do
    let(:review_status_info) do
      {
        status: 'pending',
        notes: 'Under review',
        reviewed_at: Time.current,
        reviewed_by: 'Admin User'
      }
    end

    before do
      allow(company).to receive(:review_status_info).and_return(review_status_info)
    end

    context WHEN_USER_IS_ADMIN do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'authorizes with review_status policy and renders review_status' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        get :review_status, params: { id: company.id }

        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@status)).to eq(review_status_info)
      end
    end

    context 'when user is super admin' do
      before do
        user_profile.update(super_admin: true)
      end

      it 'returns review status successfully' do
        get :review_status, params: { id: company.id }
        expect(response).to have_http_status(:ok)
      end
    end

    context WHEN_USER_IS_EMPLOYEE do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: employee_role)
      end

      it 'denies access to review status' do
        get :review_status, params: { id: company.id }
        expect(response).to have_http_status(:forbidden)
      end
    end

    context WHEN_USER_NOT_COMPANY_MEMBER do
      it 'raises RecordNotFound when user is not company member' do
        get :review_status, params: { id: company.id }
        expect(response).to have_http_status(:not_found)
      end
    end
  end

  describe 'company review status scenarios' do
    before do
      create(:company_member, profile: user_profile, company: company, access_role: admin_role)
    end

    [
      { status: 'draft', notes: nil, reviewed_at: nil, reviewed_by: nil },
      { status: 'submitted', notes: nil, reviewed_at: nil, reviewed_by: nil },
      { status: 'in_review', notes: nil, reviewed_at: Time.current, reviewed_by: SUPER_ADMIN },
      { status: 'approved', notes: 'All requirements met', reviewed_at: Time.current, reviewed_by: SUPER_ADMIN },
      { status: 'changes_requested', notes: 'Missing required documents', reviewed_at: Time.current,
        reviewed_by: SUPER_ADMIN }
    ].each do |review_data|
      context "when company review is #{review_data[:status]}" do
        before do
          allow(company).to receive(:review_status_info).and_return(review_data)
        end

        it "returns #{review_data[:status]} status" do
          allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
          get :review_status, params: { id: company.id }

          expect(response).to have_http_status(:ok)
          status = controller.instance_variable_get(:@status)
          expect(status[:status]).to eq(review_data[:status])
          expect(status[:notes]).to eq(review_data[:notes]) if review_data[:notes]
          expect(status[:reviewed_by]).to eq(review_data[:reviewed_by]) if review_data[:reviewed_by]
        end
      end
    end

    context 'when company has not been submitted for review' do
      before do
        allow(company).to receive(:review_status_info).and_return({
                                                                    status: 'draft',
                                                                    notes: nil,
                                                                    reviewed_at: nil,
                                                                    reviewed_by: nil
                                                                  })
      end

      it 'returns not_submitted status' do
        get :review_status, params: { id: company.id }

        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@status)[:status]).to eq('draft')
      end
    end
  end

  describe 'super admin access' do
    let(:other_company) { create(:company) }

    before do
      user_profile.update(super_admin: true)
    end

    it 'allows super admin to access any company' do
      get :show, params: { id: other_company.id }
      expect(response).to have_http_status(:ok)
    end

    it 'allows super admin to view review status of any company' do
      allow(other_company).to receive(:review_status_info).and_return({ status: 'pending' })
      get :review_status, params: { id: other_company.id }
      expect(response).to have_http_status(:ok)
    end
  end

  describe 'missing coverage scenarios' do
    context 'company creation edge cases' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'handles company creation with minimal params' do
        # Create tenant and access role
        tenant = create(:tenant)
        access_role = create(:access_role, :admin)
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(tenant)
        allow(AccessRole).to receive(:find_by).and_return(access_role)
        allow(controller).to receive_messages(authorize: true, verify_authorized: true)

        minimal_params = { company: { name: 'santhoshcompany', company_type: 'LLC' }, role: { id: access_role.id } }

        post :create, params: minimal_params
        expect(response).to have_http_status(:ok)
      end

      it 'handles company update with partial params' do
        update_params = { id: company.id, company: { phone: '555-1234' } }

        put :update, params: update_params
        expect(response).to have_http_status(:ok)
      end
    end

    context 'submit_for_review edge cases' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'handles submit_for_review failure' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(false)
        allow(company).to receive_message_chain(:errors, :full_messages).and_return(['Submit failed'])

        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:unprocessable_content)
      end
    end

    context 'review_status edge cases' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'handles review_status_info returning nil' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:review_status_info).and_return(nil)

        get :review_status, params: { id: company.id }
        expect(response).to have_http_status(:ok)
        expect(controller.instance_variable_get(:@status)).to be_nil
      end
    end

    context 'authorization edge cases' do
      it 'handles company not found' do
        user_profile.update(super_admin: true)

        get :show, params: { id: 999_999 }
        expect(response).to have_http_status(:not_found)
      end
    end

    context 'set_company method coverage' do
      it 'finds company by id for super admin' do
        user_profile.update(super_admin: true)

        get :show, params: { id: company.id }
        expect(controller.instance_variable_get(:@company)).to eq(company)
      end

      it 'finds company by id for regular user who is member' do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)

        get :show, params: { id: company.id }
        expect(controller.instance_variable_get(:@company)).to eq(company)
      end

      it 'raises RecordNotFound when regular user tries to access non-member company' do
        other_company = create(:company)

        get :show, params: { id: other_company.id }
        expect(response).to have_http_status(:not_found)
      end
    end

    context 'multiple companies per user' do
      let(:company2) { create(:company, owned_by: user_profile) }
      let(:company_member2) do
        create(:company_member, profile: user_profile, company: company2, access_role: admin_role)
      end

      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
        company_member2
      end

      it 'allows user to submit different companies for review' do
        allow(Company).to receive(:find).with(company.id.to_s).and_return(company)
        allow(Company).to receive(:find).with(company2.id.to_s).and_return(company2)
        allow(company).to receive(:submit_for_review!).and_return(true)
        allow(company2).to receive(:submit_for_review!).and_return(true)

        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:ok)

        post :submit_for_review, params: { id: company2.id }
        expect(response).to have_http_status(:ok)
      end

      it 'handles validation failures independently for each company' do
        allow(Company).to receive(:find).with(company.id.to_s).and_return(company)
        allow(Company).to receive(:find).with(company2.id.to_s).and_return(company2)
        allow(company).to receive(:submit_for_review!).and_return(false)
        allow(company).to receive_message_chain(:errors, :full_messages).and_return(['Company 1 validation failed'])
        allow(company2).to receive(:submit_for_review!).and_return(true)

        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:unprocessable_content)

        post :submit_for_review, params: { id: company2.id }
        expect(response).to have_http_status(:ok)
      end
    end

    context 'resubmission scenarios' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'allows resubmission when company changes were requested' do
        create(:company_review, company: company, status: 'changes_requested')
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(true)

        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:ok)
      end

      it 'prevents resubmission when company is submitted' do
        create(:company_review, company: company, status: 'submitted')
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(false)
        allow(company).to receive_message_chain(:errors, :full_messages).and_return([COMPANY_SUBMITTED_ERROR])

        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:unprocessable_content)
      end

      it 'prevents resubmission when company is approved' do
        create(:company_review, company: company, status: 'approved')
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:submit_for_review!).and_return(false)
        allow(company).to receive_message_chain(:errors, :full_messages).and_return([COMPANY_APPROVED_ERROR])

        post :submit_for_review, params: { id: company.id }
        expect(response).to have_http_status(:unprocessable_content)
      end
    end

    context 'company_params method coverage' do
      it 'permits all allowed parameters' do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)

        complex_params = {
          id: company.id,
          company: {
            name: 'Updated Company',
            fein: "#{rand(10..99)}-#{rand(1_000_000..9_999_999)}",
            company_type: 'Corporation',
            phone: '555-1234'
          }
        }
        put :update, params: complex_params
        expect(response).to have_http_status(:ok)
      end
    end
  end

  describe '#timeline' do
    context 'when user is admin' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
      end

      it 'returns timeline with all task definitions for regular company' do
        get :timeline, params: { id: company.id }

        expect(response).to have_http_status(:ok)
        timeline_steps = controller.instance_variable_get(:@timeline_steps)
        expect(timeline_steps.length).to eq(7)
        expect(timeline_steps.pluck(:title)).to include(
          'Complete Company Details',
          'Link Bank Account',
          'Configure Signatures',
          'Set Up Unions',
          'Customize Your Chart of Accounts',
          'Invite Other Payroll Admins',
          'Onboard People and Organizations'
        )
      end

      it 'filters out invite_admins for Single-member LLC' do
        company.update!(company_type: 'Single-member LLC/Sole Proprietor')

        get :timeline, params: { id: company.id }

        timeline_steps = controller.instance_variable_get(:@timeline_steps)
        expect(timeline_steps.length).to eq(6)
        expect(timeline_steps.pluck(:title)).not_to include('Invite Other Payroll Admins')
      end

      it 'maps onboarding stages to timeline steps correctly' do
        company.onboarding_stages.destroy_all
        company.onboarding_stages.create!(stage_key: 'company_details', status: 'completed')
        company.onboarding_stages.create!(stage_key: 'bank_config', status: 'pending')

        get :timeline, params: { id: company.id }

        timeline_steps = controller.instance_variable_get(:@timeline_steps)
        company_details_step = timeline_steps.find { |step| step[:title] == 'Complete Company Details' }
        bank_config_step = timeline_steps.find { |step| step[:title] == 'Link Bank Account' }

        expect(company_details_step[:status]).to eq('completed')
        expect(bank_config_step[:status]).to eq('pending')
      end

      it 'sets pending status for stages without onboarding_stage records' do
        get :timeline, params: { id: company.id }

        timeline_steps = controller.instance_variable_get(:@timeline_steps)
        signature_step = timeline_steps.find { |step| step[:title] == 'Configure Signatures' }

        expect(signature_step[:status]).to eq('pending')
      end

      it 'updates company onboarded status when timeline_onboarded? is true' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:timeline_onboarded?).and_return(true)
        expect(company).to receive(:update!).with(onboarded: true)

        get :timeline, params: { id: company.id }
      end

      it 'does not update company when timeline_onboarded? is false' do
        allow(controller).to receive(:set_company) { controller.instance_variable_set(:@company, company) }
        allow(company).to receive(:timeline_onboarded?).and_return(false)
        expect(company).not_to receive(:update!)

        get :timeline, params: { id: company.id }
      end
    end

    context 'when user is employee' do
      before do
        create(:company_member, profile: user_profile, company: company, access_role: employee_role)
      end

      it 'denies access' do
        get :timeline, params: { id: company.id }
        expect(response).to have_http_status(:forbidden)
      end
    end

    context 'when user is super admin' do
      before do
        user_profile.update(super_admin: true)
      end

      it 'allows access to any company timeline' do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
        get :timeline, params: { id: company.id }
        expect(response).to have_http_status(:ok)
      end
    end
  end
end
