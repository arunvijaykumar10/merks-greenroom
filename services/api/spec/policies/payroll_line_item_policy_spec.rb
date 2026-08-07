require 'rails_helper'

RSpec.describe PayrollLineItemPolicy, type: :policy do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:payroll_employee) do
    employee = build(:payroll_employee, payroll_run: payroll_run)
    employee.save(validate: false)
    employee
  end
  let(:payroll_line_item) do
    item = build(:payroll_line_item, payrollable: payroll_employee)
    item.save(validate: false)
    item
  end

  describe '#show?' do
    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.show?).to be true
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

      before do
        allow(Current).to receive(:company).and_return(company)
      end

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.show?).to be true
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it DENIES_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.show?).to be false
      end
    end
  end

  describe '#create?' do
    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.create?).to be true
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

      before do
        allow(Current).to receive(:company).and_return(company)
      end

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.create?).to be true
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it DENIES_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.create?).to be false
      end
    end
  end

  describe '#update?' do
    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.update?).to be true
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

      before do
        allow(Current).to receive(:company).and_return(company)
      end

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.update?).to be true
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it DENIES_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.update?).to be false
      end
    end
  end

  describe '#destroy?' do
    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.destroy?).to be true
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

      before do
        allow(Current).to receive(:company).and_return(company)
      end

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.destroy?).to be true
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it DENIES_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.destroy?).to be false
      end
    end
  end

  describe '#populate_data?' do
    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.populate_data?).to be true
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company, access_role: admin_role) }

      before do
        allow(Current).to receive(:company).and_return(company)
      end

      it ALLOWS_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.populate_data?).to be true
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it DENIES_ACCESS do
        policy = described_class.new(user, payroll_line_item)
        expect(policy.populate_data?).to be false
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
    let!(:payroll_employee1) do
      employee = build(:payroll_employee, payroll_run: payroll_run1)
      employee.save(validate: false)
      employee
    end
    let!(:payroll_employee2) do
      employee = build(:payroll_employee, payroll_run: payroll_run2)
      employee.save(validate: false)
      employee
    end
    let!(:payroll_line_item1) do
      item = build(:payroll_line_item, payrollable: payroll_employee1)
      item.save(validate: false)
      item
    end
    let!(:payroll_line_item2) do
      item = build(:payroll_line_item, payrollable: payroll_employee2)
      item.save(validate: false)
      item
    end

    context SUPER_ADMIN_CONTEXT do
      let(:user) { create(:user_profile, :super_admin) }

      it 'returns all payroll line items' do
        resolved_scope = Pundit.policy_scope(user, PayrollLineItem)
        expect(resolved_scope).to include(payroll_line_item1, payroll_line_item2)
      end
    end

    context ADMIN_CONTEXT do
      let(:user) { create(:user_profile) }
      let!(:admin_role) { create(:access_role, role_type: 'admin') }
      let!(:company_member) { create(:company_member, profile: user, company: company1, access_role: admin_role) }

      it 'returns only payroll line items from user companies' do
        resolved_scope = Pundit.policy_scope(user, PayrollLineItem)
        expect(resolved_scope).to include(payroll_line_item1)
        expect(resolved_scope).not_to include(payroll_line_item2)
      end
    end

    context EMPLOYEE_CONTEXT do
      let(:user) { create(:user_profile) }

      it 'returns no payroll line items' do
        resolved_scope = Pundit.policy_scope(user, PayrollLineItem)
        expect(resolved_scope).to be_empty
      end
    end
  end
end
