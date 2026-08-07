require 'rails_helper'

RSpec.describe AuditLogPolicy do
  let(:user) { create(:user_profile) }
  let(:audit_log) { create(:audit_log) }
  let(:policy) { described_class.new(user, audit_log) }

  describe '#index?' do
    context SUPER_ADMIN_CONTEXT do
      before do
        allow(user).to receive_messages(super_admin?: true, active?: true)
      end

      it 'allows access' do
        expect(policy.index?).to be true
      end
    end

    context NOT_SUPER_ADMIN_CONTEXT do
      before do
        allow(user).to receive_messages(super_admin?: false, active?: true)
      end

      it DENIES_ACCESS do
        expect(policy.index?).to be false
      end
    end

    context NIL_USER_CONTEXT do
      let(:policy) { described_class.new(nil, audit_log) }

      it DENIES_ACCESS do
        expect(policy).not_to be_index
      end
    end
  end

  describe '#show?' do
    context SUPER_ADMIN_CONTEXT do
      before do
        allow(user).to receive_messages(super_admin?: true, active?: true)
      end

      it 'allows access' do
        expect(policy.show?).to be true
      end
    end

    context NOT_SUPER_ADMIN_CONTEXT do
      before do
        allow(user).to receive_messages(super_admin?: false, active?: true)
      end

      it DENIES_ACCESS do
        expect(policy.show?).to be false
      end
    end

    context NIL_USER_CONTEXT do
      let(:policy) { described_class.new(nil, audit_log) }

      it DENIES_ACCESS do
        expect(policy).not_to be_show
      end
    end
  end

  describe AuditLogPolicy::Scope do
    let(:scope) { AuditLog.all }
    let(:policy_scope) { described_class.new(user, scope) }

    describe '#resolve' do
      context SUPER_ADMIN_CONTEXT do
        before do
          allow(user).to receive(:super_admin?).and_return(true)
        end

        it 'returns all audit logs' do
          expect(policy_scope.resolve).to eq(scope.all)
        end
      end

      context NOT_SUPER_ADMIN_CONTEXT do
        before do
          allow(user).to receive(:super_admin?).and_return(false)
        end

        it 'returns no audit logs' do
          expect(policy_scope.resolve).to eq(scope.none)
        end
      end

      context NIL_USER_CONTEXT do
        let(:policy_scope) { described_class.new(nil, scope) }

        it 'returns no audit logs' do
          expect(policy_scope.resolve).to eq(scope.none)
        end
      end
    end
  end
end
