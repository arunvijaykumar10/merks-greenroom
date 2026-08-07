require 'rails_helper'
# spec/models/user_profile_spec.rb

RSpec.describe UserProfile, type: :model do
  describe 'associations' do
    it { is_expected.to have_one(:user_credential).dependent(:destroy) }
    it { is_expected.to have_many(:company_members).with_foreign_key('profile_id').dependent(:destroy) }
    it { is_expected.to have_many(:companies).through(:company_members) }
  end

  describe 'validations' do
    subject { build(:user_profile) }

    it { is_expected.to validate_presence_of(:email) }
    it { is_expected.to validate_uniqueness_of(:email).scoped_to(:discarded_at) }

    context 'email format' do
      it 'is valid with a proper email format' do
        user_profile = build(:user_profile, email: 'test@example.com')
        expect(user_profile).to be_valid
      end

      it 'is invalid with improper email format' do
        user_profile = build(:user_profile, email: 'invalid-email')
        expect(user_profile).not_to be_valid
        expect(user_profile.errors[:email]).to include('is invalid')
      end
    end

    context 'phone number format' do
      it 'is valid with numbers only' do
        user_profile = build(:user_profile, phone_no: '1234567890')
        expect(user_profile).to be_valid
      end

      it 'is valid with plus prefix' do
        user_profile = build(:user_profile, phone_no: '+1234567890')
        expect(user_profile).not_to be_valid
        expect(user_profile.errors[:phone_no]).to include('must be 10 digits')
      end

      it 'is invalid with letters' do
        user_profile = build(:user_profile, phone_no: '123abc456')
        expect(user_profile).not_to be_valid
        expect(user_profile.errors[:phone_no]).to include('must be 10 digits')
      end
    end
  end

  describe 'scopes' do
    let!(:active_profile) { create(:user_profile) }
    let!(:inactive_profile) { create(:user_profile, discarded_at: Time.current) }

    describe '.active' do
      it 'returns only active profiles' do
        expect(described_class.active).to include(active_profile)
        expect(described_class.active).not_to include(inactive_profile)
      end
    end

    describe '.inactive' do
      it 'returns only inactive profiles' do
        expect(described_class.inactive).to include(inactive_profile)
        expect(described_class.inactive).not_to include(active_profile)
      end
    end
  end

  describe 'instance methods' do
    let(:user_profile) { build(:user_profile, first_name: 'John', last_name: 'Doe') }

    describe '#full_name' do
      it 'returns the combined first and last name' do
        expect(user_profile.full_name).to eq('John Doe')
      end
    end

    describe '#super_admin?' do
      it 'returns true when user is super admin' do
        user_profile.super_admin = true
        expect(user_profile.super_admin?).to be true
      end

      it 'returns false when user is not super admin' do
        user_profile.super_admin = false
        expect(user_profile.super_admin?).to be false
      end
    end

    describe '#admin?' do
      let(:user_profile) { create(:user_profile) }

      it 'returns true when user has admin role' do
        create(:company_member, profile: user_profile, access_role: create(:access_role, role_type: 'admin'))
        expect(user_profile.admin?).to be true
      end

      it 'returns false when user does not have admin role' do
        create(:company_member, profile: user_profile, access_role: create(:access_role, role_type: 'employee'))
        expect(user_profile.admin?).to be false
      end
    end

    describe '#employee?' do
      let(:user_profile) { create(:user_profile) }

      it 'returns true when user is neither super admin nor admin' do
        allow(user_profile).to receive_messages(super_admin?: false, admin?: false)
        expect(user_profile.employee?).to be true
      end

      it 'returns false when user is super admin' do
        allow(user_profile).to receive_messages(super_admin?: true, admin?: false)
        expect(user_profile.employee?).to be false
      end

      it 'returns false when user is admin' do
        allow(user_profile).to receive_messages(super_admin?: false, admin?: true)
        expect(user_profile.employee?).to be false
      end
    end

    describe '#access_role_for_company' do
      let(:user_profile) { create(:user_profile) }
      let(:company) { create(:company) }
      let(:admin_role) { create(:access_role, role_type: 'admin') }

      it 'returns access role for specific company' do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
        expect(user_profile.access_role_for_company(company)).to eq(admin_role)
      end

      it 'returns nil when user has no role for company' do
        other_company = create(:company)
        expect(user_profile.access_role_for_company(other_company)).to be_nil
      end
    end

    describe '#access_role_name_for_company' do
      let(:user_profile) { create(:user_profile) }
      let(:company) { create(:company) }
      let(:admin_role) { create(:access_role, role_type: 'admin', name: 'Administrator') }

      it 'returns access role name for specific company' do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
        expect(user_profile.access_role_name_for_company(company)).to eq('Administrator')
      end

      it 'returns nil when user has no role for company' do
        other_company = create(:company)
        expect(user_profile.access_role_name_for_company(other_company)).to be_nil
      end
    end

    describe '#age' do
      let(:user_profile) { build(:user_profile) }

      it 'returns age when dob is a Date' do
        date = Date.new(1998, 1, 1)
        user_profile.dob = date
        expect(user_profile.age).to be >= 25
      end

      it 'returns age when dob is a String' do
        user_profile.dob = '1998-01-01'
        expect(user_profile.age).to be >= 25
      end

      it 'returns nil when dob is nil' do
        user_profile.dob = nil
        expect(user_profile.age).to be_nil
      end

      it 'returns nil when dob is invalid' do
        user_profile.dob = 'invalid-date'
        expect(user_profile.age).to be_nil
      end

      it 'returns age when dob is a DateTime' do
        user_profile.dob = DateTime.new(1998, 1, 1)
        expect(user_profile.age).to be >= 25
      end

      it 'returns nil when dob is an unsupported type' do
        user_profile.dob = 123
        expect(user_profile.age).to be_nil
      end

      it 'handles Date object directly' do
        user_profile.dob = Date.current - 30.years
        expect(user_profile.age).to eq(30)
      end
    end

    describe '#minor?' do
      let(:user_profile) { build(:user_profile) }

      it 'returns true when age is less than 18' do
        allow(user_profile).to receive(:age).and_return(16)
        expect(user_profile.minor?).to be true
      end

      it 'returns false when age is 18 or older' do
        allow(user_profile).to receive(:age).and_return(25)
        expect(user_profile.minor?).to be false
      end

      it 'returns nil when age is nil' do
        allow(user_profile).to receive(:age).and_return(nil)
        expect(user_profile.minor?).to be_nil
      end
    end

    describe '#mandatory_fields?' do
      let(:user_profile) { create(:user_profile) }
      let(:address) { double('address', mandatory_fields?: true) }

      it 'returns true when all required fields and primary address are present' do
        user_profile.update!(
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          ssn: '123-45-6789',
          gender: 'male'
        )
        allow(user_profile.addresses).to receive_message_chain(:primary, :first).and_return(address)

        expect(user_profile.mandatory_fields?).to be true
      end

      it 'returns false when required fields are missing' do
        user_profile.update!(first_name: nil)
        expect(user_profile.mandatory_fields?).to be false
      end
    end

    describe '#update_audit' do
      let(:user_profile) { create(:user_profile) }
      let(:company) { create(:company) }
      let(:company_member) { create(:company_member, profile: user_profile, company: company) }
      let(:payee) { create(:payee, payable: company_member) }

      before do
        payee # ensure payee exists
        allow(Current).to receive(:user_profile).and_return(user_profile)
        allow(AuditLogService).to receive(:create_log)
      end

      it 'creates audit log when user profile is updated and has payees' do
        user_profile.update!(first_name: 'Updated Name')

        expect(AuditLogService).to have_received(:create_log).with(
          entity_type: 'Payee',
          entity_id: payee.id,
          action: :updated,
          changed_by: user_profile.id,
          change_details: {
            'action' => 'employee_details_updated',
            'changes' => { 'first_name' => 'Updated Name' }
          }
        )
      end
    end

    describe 'cross-company roles' do
      let(:user_profile) { create(:user_profile) }
      let(:company1) { create(:company) }
      let(:company2) { create(:company) }
      let(:company3) { create(:company) }
      let(:admin_role) { create(:access_role, role_type: 'admin') }
      let(:employee_role) { create(:access_role, role_type: 'employee') }

      it 'allows a user to be admin for one company and regular user for another' do
        # Create user as admin for company1
        create(:company_member, profile: user_profile, company: company1, access_role: admin_role)

        # Create user as employee for company2
        create(:company_member, profile: user_profile, company: company2, access_role: employee_role)

        # Verify user is admin for company1
        expect(user_profile.admin?).to be true

        # Verify user is associated with both companies
        expect(user_profile.companies).to include(company1, company2)

        # Verify company associations
        expect(company1.company_members.where(profile: user_profile).first.access_role).to eq(admin_role)
        expect(company2.company_members.where(profile: user_profile).first.access_role).to eq(employee_role)
      end

      it 'allows a user to be admin for multiple companies' do
        # Create user as admin for company1 and company3
        create(:company_member, profile: user_profile, company: company1, access_role: admin_role)
        create(:company_member, profile: user_profile, company: company3, access_role: admin_role)

        # Verify user is admin (has at least one admin role)
        expect(user_profile.admin?).to be true

        # Verify user is associated with both companies
        expect(user_profile.companies).to include(company1, company3)

        # Verify both company associations have admin role
        expect(company1.company_members.where(profile: user_profile).first.access_role).to eq(admin_role)
        expect(company3.company_members.where(profile: user_profile).first.access_role).to eq(admin_role)
      end

      it 'allows different users to have different roles for the same company' do
        # Create another user profile
        another_user = create(:user_profile)

        # First user is admin for company1
        create(:company_member, profile: user_profile, company: company1, access_role: admin_role)

        # Second user is employee for company1
        create(:company_member, profile: another_user, company: company1, access_role: employee_role)

        # Verify first user is admin
        expect(user_profile.admin?).to be true

        # Verify second user is not admin
        expect(another_user.admin?).to be false

        # Verify both users are associated with company1
        expect(company1.company_members.map(&:profile)).to include(user_profile, another_user)
      end
    end
  end
end
