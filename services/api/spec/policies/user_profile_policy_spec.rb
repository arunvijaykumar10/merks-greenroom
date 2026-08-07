require 'rails_helper'

RSpec.describe UserProfilePolicy do
  let(:user_profile) { create(:user_profile) }
  let(:other_user) { create(:user_profile) }
  let(:policy) { described_class.new(user_profile, other_user) }

  describe '#index?' do
    context SUPER_ADMIN_CONTEXT do
      before { user_profile.update(super_admin: true) }

      it ALLOWS_ACCESS do
        expect(policy.index?).to be true
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        expect(policy.index?).to be false
      end
    end
  end

  describe '#me?' do
    context 'when user is active' do
      before { user_profile.update(active: true) }

      it RETURNS_TRUE do
        expect(policy.me?).to be true
      end
    end

    context 'when user is inactive' do
      before { user_profile.update(active: false) }

      it RETURNS_FALSE do
        expect(policy.me?).to be false
      end
    end
  end

  describe '#create?' do
    context SUPER_ADMIN_CONTEXT do
      before { user_profile.update(super_admin: true) }

      it ALLOWS_ACCESS do
        expect(policy.create?).to be true
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        expect(policy.create?).to be false
      end
    end
  end

  describe '#update?' do
    context 'when updating own profile' do
      let(:policy) { described_class.new(user_profile, user_profile) }

      it ALLOWS_ACCESS do
        expect(policy.update?).to be true
      end
    end

    context SUPER_ADMIN_CONTEXT do
      before { user_profile.update(super_admin: true) }

      it ALLOWS_ACCESS do
        expect(policy.update?).to be true
      end
    end

    context 'when updating other profile as regular user' do
      it DENIES_ACCESS do
        expect(policy.update?).to be false
      end
    end
  end

  describe '#permitted_attributes' do
    context 'when user is super admin' do
      before { user_profile.update(super_admin: true) }

      it 'includes super_admin attribute' do
        expect(policy.permitted_attributes).to include(:super_admin)
      end
    end

    context 'when user is not super admin' do
      it 'does not include super_admin attribute' do
        expect(policy.permitted_attributes).not_to include(:super_admin)
      end
    end

    context 'when user can manage active status' do
      before { allow(policy).to receive(:can_manage_active_status?).and_return(true) }

      it 'includes active attribute' do
        expect(policy.permitted_attributes).to include(:active)
      end
    end

    context 'when user cannot manage active status' do
      before { allow(policy).to receive(:can_manage_active_status?).and_return(false) }

      it 'does not include active attribute' do
        expect(policy.permitted_attributes).not_to include(:active)
      end
    end

    it 'always includes base attributes' do
      base_attrs = %i[first_name last_name phone_no email]
      expect(policy.permitted_attributes).to include(*base_attrs)
    end
  end

  describe '#can_manage_active_status?' do
    context 'when user is super admin' do
      before { user_profile.update(super_admin: true) }

      it RETURNS_TRUE do
        expect(policy.send(:can_manage_active_status?)).to be true
      end
    end

    context 'when user is admin and record is not super admin' do
      before do
        allow(user_profile).to receive(:admin?).and_return(true)
        allow(other_user).to receive(:super_admin?).and_return(false)
      end

      it RETURNS_TRUE do
        expect(policy.send(:can_manage_active_status?)).to be true
      end
    end

    context 'when user is admin but record is super admin' do
      before do
        allow(user_profile).to receive(:admin?).and_return(true)
        allow(other_user).to receive(:super_admin?).and_return(true)
      end

      it RETURNS_FALSE do
        expect(policy.send(:can_manage_active_status?)).to be false
      end
    end

    context 'when user manages own profile' do
      let(:policy) { described_class.new(user_profile, user_profile) }

      it RETURNS_TRUE do
        expect(policy.send(:can_manage_active_status?)).to be true
      end
    end

    context 'when user is nil' do
      let(:policy) { described_class.new(nil, other_user) }

      it RETURNS_FALSE do
        expect(policy.send(:can_manage_active_status?)).to be false
      end
    end
  end

  describe 'Scope' do
    let(:scope) { described_class::Scope.new(user_profile, UserProfile.all) }

    context SUPER_ADMIN_CONTEXT do
      before { user_profile.update(super_admin: true) }

      it 'returns super admin profiles' do
        expect(scope.resolve.to_sql).to include('super_admin')
      end
    end

    context 'when user is admin' do
      before { allow(user_profile).to receive(:admin?).and_return(true) }

      it 'returns admin profiles with joins and filters' do
        sql = scope.resolve.to_sql
        expect(sql).to include('JOIN')
        expect(sql).to include('company_members')
        expect(sql).to include('access_roles')
        expect(sql).to include('super_admin')
        expect(sql).to include('role_type')
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it 'returns no profiles' do
        expect(scope.resolve).to eq(UserProfile.none)
      end
    end
  end
end
