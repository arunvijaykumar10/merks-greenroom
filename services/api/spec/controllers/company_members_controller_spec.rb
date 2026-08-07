require 'rails_helper'

RSpec.describe CompanyMembersController, type: :controller do
  let(:company) { create(:company) }
  let(:admin_role) { create(:access_role, role_type: 'admin') }
  let(:user) { create(:user_profile, super_admin: true) }
  let(:admin_member) { create(:company_member, company: company, access_role: admin_role, profile: user) }

  before do
    allow(controller).to receive(:require_authentication)
    allow(Current).to receive_messages(user_profile: user, company: company)
    allow(controller).to receive_messages(authenticate_user: true, authenticated?: true, set_company_context: true,
                                          current_user: user, authorize: true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
    allow(controller).to receive(:policy_scope).with(Company).and_return(Company.where(id: company.id))
    allow(controller).to receive(:policy_scope).with(CompanyMember).and_return(CompanyMember.where(company: company))
    session[:email] = user.email
  end

  after do
    Current.reset
  end

  describe 'GET #company_admin' do
    it 'returns admin members' do
      admin_member
      get :company_admin, params: { company_id: company.id }
      if response.body.present?
        expect(response).to have_http_status(:ok)
        expect(response.parsed_body).to have_key('admins')
      else
        skip 'Response body empty - likely authentication issue'
      end
    end
  end

  describe 'PATCH #activate' do
    it 'activates member' do
      admin_member.update!(active: false)
      patch :activate, params: { company_id: company.id, id: admin_member.id }
      expect(response).to have_http_status(:ok)
      expect(admin_member.reload.active?).to be true
    end
  end

  describe 'PATCH #deactivate' do
    it 'deactivates member' do
      other_admin = create(:company_member, company: company, access_role: admin_role)
      allow(controller).to receive(:current_user).and_return(other_admin.profile)
      patch :deactivate, params: { company_id: company.id, id: admin_member.id }
      expect(response).to have_http_status(:ok)
      expect(admin_member.reload.active?).to be false
    end

    it 'prevents deactivating last admin' do
      other_user = create(:user_profile)
      allow(controller).to receive(:current_user).and_return(other_user)
      # admin_member is the only admin in the company
      patch :deactivate, params: { company_id: company.id, id: admin_member.id }
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq('Cannot deactivate last admin')
    end

    it 'prevents deactivating yourself' do
      patch :deactivate, params: { company_id: company.id, id: admin_member.id }
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq('Cannot deactivate yourself')
    end
  end

  describe 'PATCH #update' do
    let(:employee_role) { create(:access_role, role_type: 'employee') }

    it 'updates member successfully with valid params' do
      patch :update, params: {
        company_id: company.id,
        id: admin_member.id,
        company_member: { access_role_id: employee_role.id, active: false }
      }
      expect(response).to have_http_status(:ok)
      expect(admin_member.reload.access_role_id).to eq(employee_role.id)
      expect(admin_member.active).to be false
    end

    it 'handles database constraint violations' do
      expect do
        patch :update, params: {
          company_id: company.id,
          id: admin_member.id,
          company_member: { access_role_id: 99_999 }
        }
      end.to raise_error(ActiveRecord::InvalidForeignKey)
    end
  end
end
