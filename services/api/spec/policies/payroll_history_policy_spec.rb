require 'rails_helper'

RSpec.describe PayrollHistoryPolicy, type: :policy do
  let(:company) { create(:company) }
  let(:admin_role) { create(:access_role, role_type: 'admin') }
  let(:employee_role) { create(:access_role, role_type: 'employee') }

  before do
    allow(Current).to receive(:company).and_return(company)
  end

  describe '#index?' do
    context 'when user is super admin' do
      let(:user) { create(:user_profile, super_admin: true) }

      it ALLOWS_ACCESS do
        expect(described_class.new(user, :payroll_history).index?).to be true
      end
    end

    context 'when user is company admin' do
      let(:user) { create(:user_profile) }
      let!(:company_member) do
        create(:company_member, company: company, profile: user, access_role: admin_role, active: true)
      end

      it ALLOWS_ACCESS do
        expect(described_class.new(user, :payroll_history).index?).to be true
      end
    end

    context 'when user is employee' do
      let(:user) { create(:user_profile) }
      let!(:company_member) do
        create(:company_member, company: company, profile: user, access_role: employee_role, active: true)
      end

      it DENIES_ACCESS do
        expect(described_class.new(user, :payroll_history).index?).to be false
      end
    end

    context 'when user is nil' do
      it DENIES_ACCESS do
        expect(described_class.new(nil, :payroll_history).index?).to be false
      end
    end
  end

  describe '#all_payroll_runs?' do
    context 'when user is super admin' do
      let(:user) { create(:user_profile, super_admin: true) }

      it ALLOWS_ACCESS do
        expect(described_class.new(user, :payroll_history).all_payroll_runs?).to be true
      end
    end

    context 'when user is not super admin' do
      let(:user) { create(:user_profile, super_admin: false) }

      it DENIES_ACCESS do
        expect(described_class.new(user, :payroll_history).all_payroll_runs?).to be false
      end
    end

    context 'when user is nil' do
      it DENIES_ACCESS do
        expect(described_class.new(nil, :payroll_history).all_payroll_runs?).to be false
      end
    end
  end
end
