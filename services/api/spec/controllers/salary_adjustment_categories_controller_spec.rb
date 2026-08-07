require 'rails_helper'

RSpec.describe SalaryAdjustmentCategoriesController, type: :controller do
  let(:user_profile) { create(:user_profile) }
  let(:admin_role) { create(:access_role, :admin) }
  let!(:company) do
    Company.create!(name: 'Test Company', code: 'TEST-123', company_type: 'business', phone: '1234567890',
                    owned_by: create(:user_profile), tenant: create(:tenant))
  end
  let!(:category1) do
    SalaryAdjustmentCategory.find_or_create_by(code: 'PERF') do |c|
      c.name = '+/- Performance'
      c.category_type = 'performance'
      c.active = true
    end
  end
  let!(:category2) do
    SalaryAdjustmentCategory.find_or_create_by(code: 'OT') do |c|
      c.name = 'Overtime'
      c.category_type = 'overtime'
      c.active = true
    end
  end
  let!(:inactive_category) do
    SalaryAdjustmentCategory.find_or_create_by(code: 'INACT') do |c|
      c.name = 'Inactive'
      c.category_type = 'other'
      c.active = false
    end
  end

  before do
    allow(Current).to receive(:user_profile).and_return(user_profile)
    create(:company_member, profile: user_profile, company: company, access_role: admin_role)
    allow(controller).to receive(:authorize).and_return(true)
    allow(controller).to receive(:verify_authorized)
    allow(controller).to receive(:verify_policy_scoped)
  end

  describe 'GET #index' do
    it 'returns active salary adjustment categories' do
      get :index, params: { company_id: company.id }

      expect(response).to have_http_status(:success)
      json_response = response.parsed_body
      expect(json_response['status']).to eq('success')
      expect(json_response['data'].length).to be >= 2

      category_names = json_response['data'].pluck('name')
      expect(category_names).to include('+/- Performance', 'Overtime')
      expect(category_names).not_to include('Inactive')
    end

    it 'includes all required fields' do
      get :index, params: { company_id: company.id }

      json_response = response.parsed_body
      first_category = json_response['data'].first

      expect(first_category).to have_key('id')
      expect(first_category).to have_key('name')
      expect(first_category).to have_key('code')
      expect(first_category).to have_key('category_type')
    end
  end
end
