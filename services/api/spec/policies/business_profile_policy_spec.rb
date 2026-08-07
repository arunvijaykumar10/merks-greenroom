require 'rails_helper'

RSpec.describe BusinessProfilePolicy do
  let(:user_profile) { create(:user_profile) }
  let(:business_profile) { create(:business_profile) }
  let(:policy) { described_class.new(user_profile, business_profile) }

  describe '#index?' do
    it ALLOWS_ACCESS do
      expect(policy.index?).to be true
    end
  end

  describe '#show?' do
    it ALLOWS_ACCESS do
      expect(policy.show?).to be true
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
    context SUPER_ADMIN_CONTEXT do
      before { user_profile.update(super_admin: true) }

      it ALLOWS_ACCESS do
        expect(policy.update?).to be true
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        expect(policy.update?).to be false
      end
    end
  end

  describe '#destroy?' do
    context SUPER_ADMIN_CONTEXT do
      before { user_profile.update(super_admin: true) }

      it ALLOWS_ACCESS do
        expect(policy.destroy?).to be true
      end
    end

    context NON_SUPER_ADMIN_CONTEXT do
      it DENIES_ACCESS do
        expect(policy.destroy?).to be false
      end
    end
  end

  describe '#existing_user?' do
    context 'when user is super admin' do
      before { user_profile.update(super_admin: true) }

      it 'returns true' do
        expect(policy.existing_user?).to be true
      end
    end

    context 'when user is admin' do
      let(:company) { create(:company) }
      let(:admin_role) { create(:access_role, :admin) }

      before do
        create(:company_member, profile: user_profile, company: company, access_role: admin_role)
        allow(Current).to receive(:company).and_return(company)
      end

      it 'returns true' do
        expect(policy.existing_user?).to be true
      end
    end

    context 'when user is not admin or super admin' do
      it 'returns false' do
        expect(policy.existing_user?).to be false
      end
    end
  end

  describe '#permitted_attributes' do
    it 'returns allowed attributes' do
      expected_attributes = [
        :email, :company_name, :fein,
        { addresses_attributes: %i[id address_line_1 address_line_2 city state postal_code country _destroy] }
      ]
      expect(policy.permitted_attributes).to eq(expected_attributes)
    end
  end

  describe 'Scope' do
    let(:scope) { described_class::Scope.new(user_profile, BusinessProfile.all) }

    context 'when user is super admin' do
      before { user_profile.update(super_admin: true) }

      it 'returns all business profiles' do
        expect(scope.resolve).to eq(BusinessProfile.all)
      end
    end
  end
end
