require 'rails_helper'

RSpec.describe PayrollAllowancePolicy, type: :policy do
  let(:payroll_run) { double('payroll_run') }
  let(:payroll_employee) { double('payroll_employee', payroll_run: payroll_run) }
  let(:payroll_allowance) { double('payroll_allowance', payroll_employee: payroll_employee) }
  let(:payroll_run_policy) { double('payroll_run_policy') }

  before do
    allow(PayrollRunPolicy).to receive(:new).and_return(payroll_run_policy)
  end

  describe 'permissions' do
    context 'when user is admin and can access payroll run' do
      let(:user) { double('user', present?: true) }
      let(:policy) { described_class.new(user, payroll_allowance) }

      before do
        allow(payroll_run_policy).to receive(:show?).and_return(true)
        allow(policy).to receive(:admin?).and_return(true)
      end

      context 'when payroll run is draft' do
        before do
          allow(payroll_run).to receive_messages(draft?: true, submitted?: false)
        end

        it 'allows index' do
          expect(policy.index?).to be true
        end

        it 'allows show' do
          expect(policy.show?).to be true
        end

        it 'allows create' do
          expect(policy.create?).to be true
        end

        it 'allows update' do
          expect(policy.update?).to be true
        end

        it 'allows destroy' do
          expect(policy.destroy?).to be true
        end
      end

      context 'when payroll run is submitted' do
        before do
          allow(payroll_run).to receive_messages(draft?: false, submitted?: true)
        end

        it 'allows create' do
          expect(policy.create?).to be true
        end

        it 'allows update' do
          expect(policy.update?).to be true
        end

        it 'allows destroy' do
          expect(policy.destroy?).to be true
        end
      end

      context 'when payroll run is not editable' do
        before do
          allow(payroll_run).to receive_messages(draft?: false, submitted?: false)
        end

        it 'denies create' do
          expect(policy.create?).to be false
        end

        it 'denies update' do
          expect(policy.update?).to be false
        end

        it 'denies destroy' do
          expect(policy.destroy?).to be false
        end
      end
    end

    context 'when user is not admin' do
      let(:user) { double('user', present?: true) }
      let(:policy) { described_class.new(user, payroll_allowance) }

      before do
        allow(payroll_run_policy).to receive(:show?).and_return(true)
        allow(payroll_run).to receive_messages(draft?: true, submitted?: false)
        allow(policy).to receive(:admin?).and_return(false)
      end

      it 'allows index' do
        expect(policy.index?).to be true
      end

      it 'allows show' do
        expect(policy.show?).to be true
      end

      it 'denies create' do
        expect(policy.create?).to be false
      end

      it 'denies update' do
        expect(policy.update?).to be false
      end

      it 'denies destroy' do
        expect(policy.destroy?).to be false
      end
    end

    context 'when user cannot access payroll run' do
      let(:user) { double('user', present?: true) }
      let(:policy) { described_class.new(user, payroll_allowance) }

      before do
        allow(payroll_run_policy).to receive(:show?).and_return(false)
        allow(payroll_run).to receive_messages(draft?: true, submitted?: false)
        allow(policy).to receive(:admin?).and_return(true)
      end

      it 'denies index' do
        expect(policy.index?).to be false
      end

      it 'denies show' do
        expect(policy.show?).to be false
      end

      it 'allows create (admin can modify editable payroll)' do
        expect(policy.create?).to be true
      end

      it 'allows update (admin can modify editable payroll)' do
        expect(policy.update?).to be true
      end

      it 'allows destroy (admin can modify editable payroll)' do
        expect(policy.destroy?).to be true
      end
    end

    context 'when user is not present' do
      let(:user) { double('user', present?: false) }
      let(:policy) { described_class.new(user, payroll_allowance) }

      it 'denies all actions' do
        expect(policy.index?).to be false
        expect(policy.show?).to be false
        expect(policy.create?).to be false
        expect(policy.update?).to be false
        expect(policy.destroy?).to be false
      end
    end
  end
end
