require 'rails_helper'

RSpec.describe CompanyCostCodeConfigPolicy, type: :policy do
  subject { described_class.new(user, record) }

  let(:user) { create(:user_profile, active: true) }
  let(:company) { create(:company) }
  let(:admin_role) { create(:access_role, :admin) }
  let(:employee_role) { create(:access_role, :employee) }
  let(:config) { create(:company_cost_code_config, company: company) }

  # The record can be either a Company or CompanyCostCodeConfig instance
  let(:record) { config }

  # Shared examples for common authorization scenarios
  shared_examples PERMITS_ACCESS_FOR_ACTIVE_ADMIN do
    before do
      create(:company_member, profile: user, company: company, access_role: admin_role)
    end

    it { expect(subject.public_send("#{action}?")).to be true }
  end

  shared_examples DENIES_ACCESS_FOR_NON_ADMIN do
    before do
      create(:company_member, profile: user, company: company, access_role: employee_role)
    end

    it { expect(subject.public_send("#{action}?")).to be false }
  end

  shared_examples DENIES_ACCESS_FOR_NON_MEMBER do
    it { expect(subject.public_send("#{action}?")).to be false }
  end

  shared_examples DENIES_ACCESS_FOR_INACTIVE_USER do
    before do
      user.update(active: false)
      create(:company_member, profile: user, company: company, access_role: admin_role)
    end

    it { expect(subject.public_send("#{action}?")).to be false }
  end

  shared_examples DENIES_ACCESS_FOR_NIL_USER do
    let(:user) { nil }
    it { expect(subject.public_send("#{action}?")).to be_falsy }
  end

  describe '#index?' do
    let(:action) { :index }

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context SUPER_ADMIN_CONTEXT do
      before { user.update(super_admin: true) }

      it { expect(subject.index?).to be true }
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe '#show?' do
    let(:action) { :show }

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context SUPER_ADMIN_CONTEXT do
      before { user.update(super_admin: true) }

      it { expect(subject.show?).to be true }
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe '#create?' do
    let(:action) { :create }

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe '#update?' do
    let(:action) { :update }

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe '#destroy?' do
    let(:action) { :destroy }

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe '#download_company?' do
    let(:action) { :download_company }

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe '#set_boilerplate?' do
    let(:action) { :set_boilerplate }

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe '#download_boilerplate?' do
    let(:action) { :download_boilerplate }

    context SUPER_ADMIN_CONTEXT do
      before { user.update(super_admin: true) }

      it { expect(subject.download_boilerplate?).to be true }
    end

    context AS_AN_ACTIVE_ADMIN do
      it_behaves_like PERMITS_ACCESS_FOR_ACTIVE_ADMIN
    end

    context EMPLOYEE_CONTEXT do
      it_behaves_like DENIES_ACCESS_FOR_NON_ADMIN
    end

    context AS_A_NON_MEMBER do
      it_behaves_like DENIES_ACCESS_FOR_NON_MEMBER
    end

    context AS_AN_INACTIVE_ADMIN do
      it_behaves_like DENIES_ACCESS_FOR_INACTIVE_USER
    end

    context WHEN_USER_IS_NIL do
      it_behaves_like DENIES_ACCESS_FOR_NIL_USER
    end
  end

  describe 'Scope' do
    subject { described_class::Scope.new(user, scope).resolve }

    let(:scope) { CompanyCostCodeConfig.all }

    it 'returns all records' do
      expect(subject).to eq(scope)
    end
  end
end
