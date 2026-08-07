require 'rails_helper'

RSpec.describe CompanyReviewPolicy do
  let(:user) { create(:user_profile, active: true) }
  let(:company_review) { create(:company_review) }
  let(:policy) { described_class.new(user, company_review) }

  describe '#index?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.index?).to be true
    end

    it DENIES_REGULAR_USER do
      expect(policy.index?).to be false
    end

    it DENIES_NIL_USER do
      policy_with_nil_user = described_class.new(nil, company_review)
      expect(policy_with_nil_user).not_to be_index
    end
  end

  describe '#show?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.show?).to be true
    end

    it DENIES_REGULAR_USER do
      expect(policy.show?).to be false
    end

    it DENIES_NIL_USER do
      policy_with_nil_user = described_class.new(nil, company_review)
      expect(policy_with_nil_user).not_to be_show
    end
  end

  describe '#update?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.update?).to be true
    end

    it DENIES_REGULAR_USER do
      expect(policy.update?).to be false
    end

    it DENIES_NIL_USER do
      policy_with_nil_user = described_class.new(nil, company_review)
      expect(policy_with_nil_user).not_to be_update
    end
  end

  describe '#approve?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.approve?).to be true
    end

    it DENIES_REGULAR_USER do
      expect(policy.approve?).to be false
    end

    it DENIES_NIL_USER do
      policy_with_nil_user = described_class.new(nil, company_review)
      expect(policy_with_nil_user).not_to be_approve
    end
  end

  describe '#start_review?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.start_review?).to be true
    end

    it DENIES_REGULAR_USER do
      expect(policy.start_review?).to be false
    end

    it DENIES_NIL_USER do
      policy_with_nil_user = described_class.new(nil, company_review)
      expect(policy_with_nil_user).not_to be_start_review
    end
  end

  describe '#request_changes?' do
    it ALLOWS_SUPER_ADMIN do
      allow(user).to receive(:super_admin?).and_return(true)
      expect(policy.request_changes?).to be true
    end

    it DENIES_REGULAR_USER do
      expect(policy.request_changes?).to be false
    end

    it DENIES_NIL_USER do
      policy_with_nil_user = described_class.new(nil, company_review)
      expect(policy_with_nil_user).not_to be_request_changes
    end
  end

  describe CompanyReviewPolicy::Scope do
    let(:scope) { double }
    let(:policy_scope) { described_class.new(user, scope) }

    describe '#resolve' do
      it 'returns all for super_admin' do
        allow(user).to receive(:super_admin?).and_return(true)
        expect(scope).to receive(:all)
        policy_scope.resolve
      end

      it 'returns none for regular user' do
        expect(scope).to receive(:none)
        policy_scope.resolve
      end

      it 'returns none for nil user' do
        policy_scope_nil = described_class.new(nil, scope)
        expect(scope).to receive(:none)
        policy_scope_nil.resolve
      end
    end
  end
end
