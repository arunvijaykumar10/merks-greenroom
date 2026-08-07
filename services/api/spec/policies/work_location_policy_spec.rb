require 'rails_helper'

RSpec.describe WorkLocationPolicy, type: :policy do
  let(:work_location) { double('work_location', id: 1) }

  describe 'permissions' do
    context 'when user is super admin' do
      let(:user) { double('user', super_admin?: true, present?: true, companies: double('companies')) }
      let(:policy) { described_class.new(user, work_location) }

      it ALLOWS_INDEX do
        expect(policy.index?).to be true
      end

      it 'allows show' do
        expect(policy.show?).to be true
      end
    end

    context 'when user has access to work location' do
      let(:companies) { double('companies') }
      let(:user) { double('user', super_admin?: false, present?: true, companies: companies) }
      let(:policy) { described_class.new(user, work_location) }

      before do
        allow(companies).to receive(:pluck).with(:work_location_ids).and_return([[1, 2], [3]])
      end

      it ALLOWS_INDEX do
        expect(policy.index?).to be true
      end

      it 'allows show' do
        expect(policy.show?).to be true
      end
    end

    context 'when user does not have access to work location' do
      let(:companies) { double('companies') }
      let(:user) { double('user', super_admin?: false, present?: true, companies: companies) }
      let(:policy) { described_class.new(user, work_location) }

      before do
        allow(companies).to receive(:pluck).with(:work_location_ids).and_return([[2, 3], [4]])
      end

      it ALLOWS_INDEX do
        expect(policy.index?).to be true
      end

      it 'denies show' do
        expect(policy.show?).to be false
      end
    end

    context 'when user is not present' do
      let(:user) { double('user', present?: false, super_admin?: false) }
      let(:policy) { described_class.new(user, work_location) }

      it 'denies index' do
        expect(policy.index?).to be false
      end

      it 'denies show' do
        expect(policy.show?).to be false
      end
    end
  end

  describe WorkLocationPolicy::Scope do
    let(:scope) { double('scope') }

    context 'when user is super admin' do
      let(:user) { double('user', super_admin?: true) }

      it 'returns all records' do
        expect(scope).to receive(:all)
        described_class.new(user, scope).resolve
      end
    end

    context 'when user is not super admin' do
      let(:user) { double('user', super_admin?: false, companies: double('companies')) }
      let(:filtered_scope) { double('filtered_scope') }

      it 'returns scoped records by user work locations' do
        allow(user.companies).to receive(:pluck).with(:work_location_ids).and_return([[1, 2], [3, 4]])
        expect(scope).to receive(:where).with(id: [1, 2, 3, 4]).and_return(filtered_scope)
        described_class.new(user, scope).resolve
      end
    end
  end
end
