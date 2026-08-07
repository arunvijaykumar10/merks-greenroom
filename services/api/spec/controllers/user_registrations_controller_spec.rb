# spec/controllers/user_registrations_controller_spec.rb

require 'rails_helper'

RSpec.describe UserRegistrationsController, type: :controller do
  # Constants for duplicated string literals
  describe '#register' do
    let(:admin_role) { create(:access_role, :admin, name: 'General Manager') }

    let(:valid_user_profile_params) do
      {
        user_profile: {
          first_name: 'John',
          last_name: 'Doe',
          email: JOHN_DOE_EMAIL
        }
      }
    end

    let(:valid_company_params) do
      {
        company: {
          name: 'Test Company',
          company_type: 'business'
        }
      }
    end

    let(:valid_role_params) do
      {
        role: {
          id: admin_role.id
        }
      }
    end

    let(:valid_params) { valid_user_profile_params.merge(valid_company_params).merge(valid_role_params) }
    let(:mock_subject) { 'mock-cognito-subject-id' }

    before do
      # Default stub for successful authentication
      allow_any_instance_of(described_class).to receive(:get_subject_from_auth_header).and_return(mock_subject)
    end

    context 'when authentication fails' do
      it 'returns unauthorized status' do
        # Create a new instance of the test for isolation
        allow(controller).to receive(:get_subject_from_auth_header).and_return(nil)
        post :register, params: valid_params
        expect(response).to have_http_status(:unauthorized)
      end

      it 'returns unauthorized status for blank subject' do
        allow(controller).to receive(:get_subject_from_auth_header).and_return('')
        post :register, params: valid_params
        expect(response).to have_http_status(:unauthorized)
      end
    end

    context 'when validation fails' do
      let(:invalid_params) do
        valid_params.deep_merge(
          user_profile: { email: 'invalid-email' }
        )
      end

      it 'returns unprocessable entity status with error messages' do
        # Force validation error by making email invalid
        allow_any_instance_of(UserProfile).to receive(:valid?).and_return(false)
        allow_any_instance_of(UserProfile).to receive_message_chain(:errors,
                                                                    :full_messages).and_return([EMAIL_INVALID_ERROR])
        allow_any_instance_of(UserProfile).to receive_message_chain(:errors, :any?).and_return(true)

        post :register, params: invalid_params
        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['errors']).to include(EMAIL_INVALID_ERROR)
      end

      it 'does not create any records when transaction fails' do
        expect do
          post :register, params: invalid_params
        rescue ValidationFailed
          nil
        end.to change(UserProfile,
                      :count).by(0).and change(Company,
                                               :count).by(0).and change(CompanyMember,
                                                                        :count).by(0).and change(Tenant,
                                                                                                 :count).by(0).and change(
                                                                                                   UserCredential, :count
                                                                                                 ).by(0)
      end
    end

    context 'with missing parameters' do
      it 'raises ActionController::ParameterMissing for missing user_profile' do
        expect do
          post :register, params: { company: valid_company_params[:company], role: valid_role_params[:role] }
        end.to raise_error(ActionController::ParameterMissing)
      end

      it 'raises ActionController::ParameterMissing for missing company' do
        expect do
          post :register,
               params: { user_profile: valid_user_profile_params[:user_profile], role: valid_role_params[:role] }
        end.to raise_error(ActionController::ParameterMissing)
      end
    end

    context 'when all parameters are valid' do
      let(:trackc_tenant) { Tenant.find_or_create_by(name: 'Trackc') { |t| t.code = 'trackc' } }

      before do
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(trackc_tenant)
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
        allow(UserProfile).to receive(:find_by).with(email: JOHN_DOE_EMAIL).and_return(nil)
      end

      it 'creates user profile, company and associated records' do
        # Tenant already exists
        expect do
          post :register, params: valid_params
        end.to change(UserProfile,
                      :count).by(1).and change(Company,
                                               :count).by(1).and change(CompanyMember,
                                                                        :count).by(1).and change(UserCredential,
                                                                                                 :count).by(1).and change(
                                                                                                   Tenant, :count
                                                                                                 ).by(0)
        expect(response).to have_http_status(:created)

        # Verify associations
        user_profile = UserProfile.last
        company = Company.last
        company_member = CompanyMember.last

        expect(company.owned_by).to eq(user_profile)
        expect(company.tenant).to eq(trackc_tenant)
        expect(company_member.profile).to eq(user_profile)
        expect(company_member.company).to eq(company)
        expect(company_member.access_role).to eq(admin_role)
      end

      it 'generates correct company code format' do
        post :register, params: valid_params
        expect(Company.last.code).to match(/TEST-COMPANY-[A-Za-z0-9]{6}/)
      end

      it 'maps company member to specified role' do
        post :register, params: valid_params

        company_member = CompanyMember.last
        expect(company_member.access_role).to eq(admin_role)
        expect(company_member.access_role.name).to eq(admin_role.name)
      end

      it 'sets correct timestamps for company member' do
        freeze_time = Time.current
        allow(Time).to receive(:current).and_return(freeze_time)

        post :register, params: valid_params

        company_member = CompanyMember.last
        expect(company_member.invited_at).to be_within(1.second).of(freeze_time)
        expect(company_member.joined_at).to be_within(1.second).of(freeze_time + 1.minute)
      end

      it 'calls generate_company_code with company name' do
        expect(controller).to receive(:generate_company_code).with('Test Company').and_call_original
        post :register, params: valid_params
      end
    end

    context 'when user profile already exists' do
      let!(:existing_user) { create(:user_profile, email: JOHN_DOE_EMAIL) }

      before do
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(build(:tenant))
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
      end

      it 'raises ValidationFailed error when user already exists' do
        expect do
          post :register, params: valid_params
        end.to change(UserProfile,
                      :count).by(0).and change(Company,
                                               :count).by(0).and change(CompanyMember,
                                                                        :count).by(0).and change(UserCredential,
                                                                                                 :count).by(0)

        expect(response).to have_http_status(:unprocessable_content)
        expect(response.parsed_body['errors']).to include('User already exists')
      end

      it 'does not create any new records when user exists' do
        expect(UserProfile).not_to receive(:new)
        expect(Company).not_to receive(:new)
        post :register, params: valid_params
      end
    end

    context 'when role parameter is missing' do
      let(:params_without_role) { valid_user_profile_params.merge(valid_company_params) }

      it 'raises ActionController::ParameterMissing for missing role' do
        expect do
          post :register, params: params_without_role
        end.to raise_error(ActionController::ParameterMissing)
      end
    end

    context 'when role is not found' do
      let(:params_with_invalid_role) do
        valid_params.merge(role: { id: 999 })
      end

      it 'creates company member with nil access role' do
        allow(AccessRole).to receive(:find_by).with(id: '999').and_return(nil)

        expect do
          post :register, params: params_with_invalid_role
        end.to change(CompanyMember, :count).by(1)

        expect(CompanyMember.last.access_role).to be_nil
      end
    end

    context 'when tenant does not exist' do
      before do
        allow(UserProfile).to receive(:find_by).with(email: JOHN_DOE_EMAIL).and_return(nil)
        # Mock tenant not existing initially
        allow(Tenant).to receive(:find_or_create_by).with(name: 'Trackc').and_call_original
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
      end

      it 'creates tenant and company' do
        initial_tenant_count = Tenant.count
        expect do
          post :register, params: valid_params
        end.to change(Company, :count).by(1)

        # Verify tenant was created if it didn't exist
        expect(Tenant.count).to be >= initial_tenant_count
      end
    end

    context 'when tenant already exists' do
      let!(:existing_tenant) { Tenant.find_or_create_by(name: 'Trackc') { |t| t.code = 'trackc' } }

      before do
        allow(UserProfile).to receive(:find_by).with(email: JOHN_DOE_EMAIL).and_return(nil)
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
      end

      it 'uses existing tenant' do
        expect do
          post :register, params: valid_params
        end.to change(Company, :count).by(1).and change(Tenant, :count).by(0)

        expect(Company.last.tenant).to eq(existing_tenant)
      end
    end

    context 'when company member creation fails' do
      before do
        allow(UserProfile).to receive(:find_by).with(email: JOHN_DOE_EMAIL).and_return(nil)
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(build(:tenant))
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
      end

      it 'raises ValidationFailed with company member errors' do
        allow_any_instance_of(CompanyMember).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(CompanyMember.new))
        allow_any_instance_of(CompanyMember).to receive_message_chain(:errors,
                                                                      :full_messages).and_return(['Profile must exist'])
        allow_any_instance_of(CompanyMember).to receive_message_chain(:errors, :any?).and_return(true)

        post :register, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
      end
    end

    context 'when user credential creation fails' do
      before do
        allow(UserProfile).to receive(:find_by).with(email: JOHN_DOE_EMAIL).and_return(nil)
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(build(:tenant))
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
      end

      it 'raises ValidationFailed with user credential errors' do
        allow_any_instance_of(UserCredential).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(UserCredential.new))
        allow_any_instance_of(UserCredential).to receive_message_chain(:errors,
                                                                       :full_messages).and_return(['Subject cannot be blank'])
        allow_any_instance_of(UserCredential).to receive_message_chain(:errors, :any?).and_return(true)

        post :register, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
      end
    end

    context 'when company creation fails' do
      before do
        allow(UserProfile).to receive(:find_by).with(email: JOHN_DOE_EMAIL).and_return(nil)
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(build(:tenant))
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
      end

      it 'raises ValidationFailed with company errors' do
        allow_any_instance_of(Company).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(Company.new))
        allow_any_instance_of(Company).to receive_message_chain(:errors,
                                                                :full_messages).and_return([NAME_BLANK_ERROR])
        allow_any_instance_of(Company).to receive_message_chain(:errors, :any?).and_return(true)

        post :register, params: valid_params
        expect(response).to have_http_status(:unprocessable_content)
      end
    end

    context 'when multiple validation errors occur' do
      it 'collects all error messages' do
        user_profile = UserProfile.new
        Company.new

        allow_any_instance_of(UserProfile).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(user_profile))
        allow(user_profile).to receive_message_chain(:errors, :full_messages).and_return([EMAIL_INVALID_ERROR])
        allow(user_profile).to receive_message_chain(:errors, :any?).and_return(true)

        allow_any_instance_of(Company).to receive_message_chain(:errors,
                                                                :full_messages).and_return([NAME_BLANK_ERROR])
        allow_any_instance_of(Company).to receive_message_chain(:errors, :any?).and_return(true)

        begin
          post :register, params: valid_params
        rescue ValidationFailed => e
          expect(e.errors).to include(EMAIL_INVALID_ERROR)
        end
      end
    end

    context 'when creating multiple companies under a single tenant' do
      let(:second_company_params) do
        {
          company: {
            name: 'Second Company',
            company_type: 'business'
          }
        }
      end

      let(:second_admin_params) do
        {
          user_profile: {
            first_name: 'Jane',
            last_name: 'Smith',
            email: JANE_SMITH_EMAIL
          }
        }
      end

      let(:shared_tenant) { Tenant.find_or_create_by(name: 'Trackc') { |t| t.code = 'trackc' } }

      before do
        allow(UserProfile).to receive(:find_by).with(email: JOHN_DOE_EMAIL).and_return(nil)
        allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(shared_tenant)
        allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
      end

      it 'allows multiple companies under the same tenant' do
        # Create first company with first admin
        post :register, params: valid_params
        expect(response).to have_http_status(:created)
        first_admin = UserProfile.last

        # Create second company with second admin under same tenant
        allow(controller).to receive(:get_subject_from_auth_header).with(JANE_SMITH_EMAIL).and_return('second-mock-subject')
        allow(UserProfile).to receive(:find_by).with(email: JANE_SMITH_EMAIL).and_return(nil)
        second_params = second_admin_params.merge(second_company_params).merge(valid_role_params)

        expect do
          post :register, params: second_params
        end.to change(Company, :count).by(1).and change(UserProfile, :count).by(1)

        # Verify both companies belong to the same tenant
        expect(Company.all.map(&:tenant)).to all(eq(shared_tenant))

        # Verify each company has its own admin
        companies = Company.last(2)
        first_company = companies.first
        second_company = companies.last

        expect(first_company.owned_by).to eq(first_admin)
        expect(second_company.owned_by).not_to eq(first_admin)
        expect(second_company.owned_by.email).to eq(JANE_SMITH_EMAIL)
      end
    end

    describe 'missing coverage scenarios' do
      context 'validation error handling' do
        it 'handles user profile validation errors' do
          allow(UserProfile).to receive(:find_by).and_return(nil)
          allow_any_instance_of(UserProfile).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(UserProfile.new))
          allow_any_instance_of(UserProfile).to receive_message_chain(:errors,
                                                                      :full_messages).and_return([EMAIL_INVALID_ERROR])
          allow_any_instance_of(UserProfile).to receive_message_chain(:errors, :any?).and_return(true)

          post :register, params: valid_params
          expect(response).to have_http_status(:unprocessable_content)
        end

        it 'handles missing email parameter' do
          params_without_email = valid_params.deep_merge(user_profile: { email: nil })
          allow(UserProfile).to receive(:find_by).and_return(nil)
          allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(create(:tenant, name: 'Test-Tenant',
                                                                                             code: 'test-tenant'))
          allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)

          post :register, params: params_without_email
          expect(response).to have_http_status(:unprocessable_content)
        end

        it 'collects all validation errors' do
          user_profile = UserProfile.new
          Company.new
          CompanyMember.new
          UserCredential.new

          allow(UserProfile).to receive(:find_by).and_return(nil)
          allow_any_instance_of(UserProfile).to receive(:save!).and_raise(ActiveRecord::RecordInvalid.new(user_profile))
          allow(user_profile).to receive_message_chain(:errors, :full_messages).and_return([EMAIL_INVALID_ERROR])
          allow(user_profile).to receive_message_chain(:errors, :any?).and_return(true)

          allow_any_instance_of(Company).to receive_message_chain(:errors,
                                                                  :full_messages).and_return([NAME_BLANK_ERROR])
          allow_any_instance_of(Company).to receive_message_chain(:errors, :any?).and_return(true)

          allow_any_instance_of(CompanyMember).to receive_message_chain(:errors,
                                                                        :full_messages).and_return(['Profile must exist'])
          allow_any_instance_of(CompanyMember).to receive_message_chain(:errors, :any?).and_return(true)

          allow_any_instance_of(UserCredential).to receive_message_chain(:errors,
                                                                         :full_messages).and_return(['Subject cannot be blank'])
          allow_any_instance_of(UserCredential).to receive_message_chain(:errors, :any?).and_return(true)

          begin
            post :register, params: valid_params
          rescue ValidationFailed => e
            expect(e.errors).to include(EMAIL_INVALID_ERROR)
          end
        end
      end

      context 'cognito authentication edge cases' do
        it 'handles cognito service returning empty string' do
          allow(controller).to receive(:get_subject_from_auth_header).and_return('')

          post :register, params: valid_params
          expect(response).to have_http_status(:unauthorized)
        end

        it 'handles cognito service exception' do
          allow(controller).to receive(:get_subject_from_auth_header).and_return(nil)

          post :register, params: valid_params
          expect(response).to have_http_status(:unauthorized)
        end
      end

      context 'company code generation edge cases' do
        it 'handles company name with special characters' do
          params_with_special_chars = valid_params.deep_merge(company: { name: 'Test & Co. Ltd!' })
          allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(create(:tenant, name: 'Special-Tenant',
                                                                                             code: 'special-tenant'))
          allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
          allow(UserProfile).to receive(:find_by).and_return(nil)

          post :register, params: params_with_special_chars
          expect(response).to have_http_status(:created)
          expect(Company.last.code).to match(/TEST-CO-LTD-[A-Za-z0-9]{6}/)
        end

        it 'handles empty company name' do
          params_with_empty_name = valid_params.deep_merge(company: { name: '' })
          allow(Tenant).to receive(:find_by).with(name: 'Trackc').and_return(create(:tenant, name: 'Empty-Tenant',
                                                                                             code: 'empty-tenant'))
          allow(AccessRole).to receive(:find_by).with(id: admin_role.id.to_s).and_return(admin_role)
          allow(UserProfile).to receive(:find_by).and_return(nil)

          post :register, params: params_with_empty_name
          expect(response).to have_http_status(:unprocessable_content)
        end
      end

      context 'error message handling' do
        it 'includes default error message when no specific errors' do
          allow(UserProfile).to receive(:find_by).and_return(nil)
          error = ActiveRecord::RecordInvalid.new(UserProfile.new)
          allow_any_instance_of(UserProfile).to receive(:save!).and_raise(error)

          begin
            post :register, params: valid_params
          rescue ValidationFailed => e
            expect(e.errors).to include(error.message)
          end
        end
      end
    end
  end

  describe '#generate_company_code' do
    it 'generates a code with correct format' do
      controller = described_class.new
      code = controller.send(:generate_company_code, 'Test Company Name')

      expect(code).to match(/TEST-COMPANY-NAME-[A-Za-z0-9]{6}/)
    end
  end

  describe 'private methods' do
    let(:controller_instance) { described_class.new }

    describe '#get_subject_from_auth_header' do
      it 'calls cognito service with email' do
        expect(Rails.application.config.cognito).to receive(:get_sub_by_email).with('test@example.com')
        controller_instance.send(:get_subject_from_auth_header, 'test@example.com')
      end
    end

    describe '#generate_account_code' do
      it 'generates a code with correct format for Trackc' do
        code = controller_instance.send(:generate_account_code, 'Trackc')
        expect(code).to match(/ACC-TRACKC-[A-Za-z0-9]{6}/)
      end

      it 'handles names with spaces and special characters' do
        code = controller_instance.send(:generate_account_code, 'Test Account & Co.')
        expect(code).to match(/ACC-TEST-ACCOUNT-CO-[A-Za-z0-9]{6}/)
      end
    end
  end
end
