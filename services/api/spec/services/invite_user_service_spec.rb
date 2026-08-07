require 'rails_helper'

RSpec.describe InviteUserService do
  let(:email) { 'test@example.com' }
  let(:admin_access_role) { create(:access_role, role_type: 'admin') }
  let(:super_admin) { create(:user_profile, super_admin: true) }

  before do
    allow(Rails.application.config).to receive(:cognito).and_return(
      double(
        invite_user: double(user: double(attributes: [double(name: 'sub', value: 'test-subject')])),
        user_exists?: false,
        get_sub_by_email: 'test-subject'
      )
    )
  end

  describe '#call' do
    context 'when creating super admin' do
      let(:service) { described_class.new(current_user: super_admin, company: nil) }

      it 'creates user without company membership' do
        result = service.call(email: email, super_admin: true,
                              user_attributes: { first_name: 'John', last_name: 'Doe' })

        expect(result[:user].super_admin).to be true
        expect(result[:user].company_members.count).to eq 0
      end
    end

    context 'when creating regular user with role' do
      let(:company) { create(:company) }
      let(:access_role) { create(:access_role) }
      let(:service) { described_class.new(current_user: create(:user_profile), company: company) }

      it 'creates user and company membership' do
        result = service.call(email: email, access_role_id: access_role.id,
                              user_attributes: { first_name: 'Jane', last_name: 'Smith' })

        expect(result[:user].super_admin).to be false
        expect(result[:user].company_members.count).to eq 1
        expect(result[:user].company_members.first.access_role).to eq access_role
      end
    end

    context 'when user already exists' do
      let(:company) { create(:company) }
      let(:access_role) { create(:access_role) }
      let(:service) { described_class.new(current_user: create(:user_profile), company: company) }
      let!(:existing_user) { create(:user_profile, email: email) }

      before do
        allow(Rails.application.config.cognito).to receive(:user_exists?).with(email).and_return(true)
      end

      it 'finds existing user and creates company membership' do
        result = service.call(email: email, access_role_id: access_role.id)

        expect(result[:user]).to eq existing_user
        expect(result[:user].company_members.count).to eq 1
      end
    end

    context 'when cognito creation fails' do
      let(:service) { described_class.new(current_user: super_admin, company: nil) }

      before do
        allow(Rails.application.config.cognito).to receive(:invite_user).and_raise(StandardError.new('Cognito error'))
      end

      it RETURNS_ERROR_DESCRIPTION do
        result = service.call(email: email, super_admin: true,
                              user_attributes: { first_name: 'John', last_name: 'Doe' })
        expect(result[:error]).to match(/Failed to create Cognito user/)
      end
    end

    context 'when company is required but missing' do
      let(:access_role) { create(:access_role) }
      let(:service) { described_class.new(current_user: create(:user_profile), company: nil) }

      it RETURNS_ERROR_DESCRIPTION do
        result = service.call(email: email, access_role_id: access_role.id,
                              user_attributes: { first_name: 'John', last_name: 'Doe' })
        expect(result[:error]).to eq('Company required for role assignment')
      end
    end

    context 'permission restrictions' do
      let(:company) { create(:company) }
      let(:admin_role) { create(:access_role, role_type: 'admin') }

      context 'when super admin tries to create admin user' do
        let(:super_admin) { create(:user_profile, super_admin: true) }
        let(:service) { described_class.new(current_user: super_admin, company: company) }

        it RETURNS_ERROR_DESCRIPTION do
          result = service.call(email: email, access_role_id: admin_role.id,
                                user_attributes: { first_name: 'Admin', last_name: 'User' })
          expect(result[:error]).to eq('Super admin cannot create admin users')
        end
      end

      context 'when admin tries to create super admin user' do
        let(:admin_user) { create(:user_profile, super_admin: false) }
        let(:service) { described_class.new(current_user: admin_user, company: company) }

        it RETURNS_ERROR_DESCRIPTION do
          result = service.call(email: email, super_admin: true,
                                user_attributes: { first_name: 'Super', last_name: 'Admin' })
          expect(result[:error]).to eq('Admin cannot create super admin users')
        end
      end
    end
  end
end
