require 'rails_helper'

RSpec.describe PayrollRunPolicy, type: :policy do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end

  describe '#index?' do
    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_run)
        expect(policy.index?).to be true
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_run)
        expect(policy.index?).to be true
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it DENIES_ACCESS do
        policy = described_class.new(user, payroll_run)
        expect(policy.index?).to be false
      end
    end
  end

  describe '#show?' do
    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_run)
        expect(policy.show?).to be true
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_run)
        expect(policy.show?).to be true
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it DENIES_ACCESS do
        policy = described_class.new(user, payroll_run)
        expect(policy.show?).to be false
      end
    end
  end

  %w[new? create? payees? payroll_employees? update? destroy? process? add_third_party? bulk?].each do |method|
    describe "##{method}" do
      context ADMIN_CONTEXT do
        let(:user) { create(:user_profile) }
        let!(:admin_role) { create(:access_role, role_type: 'admin') }
        let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

        it ALLOWS_ACCESS do
          policy = described_class.new(user, payroll_run)
          expect(policy.send(method)).to be true
        end
      end

      context 'when user is super admin without admin role' do
        let(:user) { create(:user_profile, :super_admin) }

        it DENIES_ACCESS do
          policy = described_class.new(user, payroll_run)
          expect(policy.send(method)).to be false
        end
      end

      context EMPLOYEE_CONTEXT do
        let(:user) { create(:user_profile) }

        it DENIES_ACCESS do
          policy = described_class.new(user, payroll_run)
          expect(policy.send(method)).to be false
        end
      end
    end
  end

  describe 'Scope' do
    let!(:company1) { create(:company) }
    let!(:company2) { create(:company) }
    let!(:payroll_run1) do
      run = build(:payroll_run, company: company1)
      run.save(validate: false)
      run
    end
    let!(:payroll_run2) do
      run = build(:payroll_run, company: company2)
      run.save(validate: false)
      run
    end

    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it 'returns all payroll runs' do
        resolved_scope = Pundit.policy_scope(user, PayrollRun)
        expect(resolved_scope).to include(payroll_run1, payroll_run2)
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company1, access_role: admin_role) }

      it 'returns only payroll runs from user companies' do
        resolved_scope = Pundit.policy_scope(user, PayrollRun)
        expect(resolved_scope).to include(payroll_run1)
        expect(resolved_scope).not_to include(payroll_run2)
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it 'returns no payroll runs' do
        resolved_scope = Pundit.policy_scope(user, PayrollRun)
        expect(resolved_scope).to be_empty
      end
    end
  end
end
