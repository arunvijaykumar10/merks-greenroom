require 'rails_helper'

RSpec.describe AccessRole, type: :model do
  before do
    CompanyMember.delete_all
    PayeeUnionConfig.delete_all if defined?(PayeeUnionConfig)
    ExternalCompanyMember.delete_all
    UnionRuleVersion.delete_all if defined?(UnionRuleVersion)
    described_class.delete_all
  end

  describe 'factories' do
    it 'has a valid default factory' do
      expect(build(:access_role)).to be_valid
    end

    it 'creates a valid admin role' do
      admin_role = build(:access_role, :admin)
      expect(admin_role).to be_valid
      expect(admin_role.name).to match(/Admin Role \d+/)
      expect(admin_role.role_type).to eq('admin')
      expect(admin_role.category).to be_nil
    end

    it 'creates a valid employee actor role' do
      actor_role = build(:access_role, :employee_actor)
      expect(actor_role).to be_valid
      expect(actor_role.name).to match(/Actor \d+/)
      expect(actor_role.category).to eq('union')
      expect(actor_role.role_type).to eq('employee')
    end

    it 'creates unique names with sequence' do
      role1 = create(:access_role)
      role2 = create(:access_role)
      expect(role1.name).not_to eq(role2.name)
    end
  end

  describe 'validations' do
    it 'requires a name' do
      role = build(:access_role, name: nil)
      expect(role).not_to be_valid
      expect(role.errors[:name]).to include("can't be blank")
    end

    it 'requires a role_type' do
      role = build(:access_role, role_type: nil)
      expect(role).not_to be_valid
      expect(role.errors[:role_type]).to include("can't be blank")
    end
  end

  describe 'role types' do
    it 'identifies admin roles' do
      admin_role = create(:access_role, :admin)
      expect(admin_role.role_type).to eq('admin')
    end

    it 'identifies employee roles' do
      employee_role = create(:access_role)
      expect(employee_role.role_type).to eq('employee')
    end
  end

  describe 'administrator roles' do
    let(:admin_role_names) do
      [
        'General Manager',
        'Assistant/Associate General Manager',
        'Company Manager',
        'Assistant/Associate Company Manager',
        'Accountant',
        'Bookkeeper',
        'Finance Director/Manager',
        'Producer',
        'Custom or Other Authorized Member'
      ]
    end

    it 'verifies all administrator roles exist' do
      admin_role_names.each do |role_name|
        described_class.create!(name: role_name, role_type: 'admin', category: nil)

        role = described_class.find_by(name: role_name)
        expect(role).to be_present
        expect(role.role_type).to eq('admin')
        expect(role.category).to be_nil
      end
    end
  end
end
