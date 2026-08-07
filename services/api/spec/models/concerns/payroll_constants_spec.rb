# frozen_string_literal: true

require 'rails_helper'

RSpec.describe PayrollConstants do
  # Override setup_fixtures to prevent ActiveRecord::TestFixtures from running
  # Module specs don't need database fixtures
  def setup_fixtures(config = nil)
    # No-op for module specs
  end

  def teardown_fixtures
    # No-op for module specs
  end

  describe 'PAYROLL_STATUSES' do
    it 'defines all expected statuses' do
      expect(PayrollConstants::PAYROLL_STATUSES.keys).to contain_exactly(
        :draft, :pending, :processing, :paid, :partially_paid, :failed, :cancelled
      )
    end

    it 'maps symbols to string values' do
      expect(PayrollConstants::PAYROLL_STATUSES[:draft]).to eq('draft')
      expect(PayrollConstants::PAYROLL_STATUSES[:pending]).to eq('pending')
      expect(PayrollConstants::PAYROLL_STATUSES[:paid]).to eq('paid')
    end

    it 'is frozen' do
      expect(PayrollConstants::PAYROLL_STATUSES).to be_frozen
    end
  end

  describe 'VALID_PAYROLL_STATUSES' do
    it 'returns all status values as an array' do
      expect(PayrollConstants::VALID_PAYROLL_STATUSES).to contain_exactly(
        'draft', 'pending', 'processing', 'paid', 'partially_paid', 'failed', 'cancelled'
      )
    end

    it 'is frozen' do
      expect(PayrollConstants::VALID_PAYROLL_STATUSES).to be_frozen
    end
  end

  describe 'PAYROLL_TYPES' do
    it 'defines all expected types' do
      expect(PayrollConstants::PAYROLL_TYPES.keys).to contain_exactly(
        :regular, :investor_distribution, :off_cycle, :prepay, :amendment
      )
    end

    it 'is frozen' do
      expect(PayrollConstants::PAYROLL_TYPES).to be_frozen
    end
  end

  describe 'VALID_PAYROLL_TYPES' do
    it 'returns all type values as an array' do
      expect(PayrollConstants::VALID_PAYROLL_TYPES).to contain_exactly(
        'regular', 'investor_distribution', 'off_cycle', 'prepay', 'amendment'
      )
    end
  end

  describe 'PAY_FREQUENCIES' do
    it 'defines all expected frequencies' do
      expect(PayrollConstants::PAY_FREQUENCIES.keys).to contain_exactly(
        :weekly, :biweekly, :bi_weekly, :monthly
      )
    end

    it 'is frozen' do
      expect(PayrollConstants::PAY_FREQUENCIES).to be_frozen
    end
  end

  describe 'PAYEE_TYPES' do
    it 'defines all expected payee types' do
      expect(PayrollConstants::PAYEE_TYPES.keys).to contain_exactly(
        :employee, :contractor, :vendor, :loanout
      )
    end

    it 'maps to correct string values' do
      expect(PayrollConstants::PAYEE_TYPES[:employee]).to eq('employee')
      expect(PayrollConstants::PAYEE_TYPES[:contractor]).to eq('contractor')
      expect(PayrollConstants::PAYEE_TYPES[:vendor]).to eq('vendor')
      expect(PayrollConstants::PAYEE_TYPES[:loanout]).to eq('loanout')
    end

    it 'is frozen' do
      expect(PayrollConstants::PAYEE_TYPES).to be_frozen
    end
  end

  describe 'VALID_PAYEE_TYPES' do
    it 'returns all payee type values' do
      expect(PayrollConstants::VALID_PAYEE_TYPES).to contain_exactly(
        'employee', 'contractor', 'vendor', 'loanout'
      )
    end
  end

  describe 'THIRD_PARTY_TYPES' do
    it 'defines all expected third party types' do
      expect(PayrollConstants::THIRD_PARTY_TYPES.keys).to contain_exactly(
        :vendor, :contractor, :agent, :manager, :child_trust
      )
    end

    it 'is frozen' do
      expect(PayrollConstants::THIRD_PARTY_TYPES).to be_frozen
    end
  end

  describe 'VALID_THIRD_PARTY_TYPES' do
    it 'returns all third party type values' do
      expect(PayrollConstants::VALID_THIRD_PARTY_TYPES).to contain_exactly(
        'vendor', 'contractor', 'agent', 'manager', 'child_trust'
      )
    end
  end

  describe 'VALID_STATUS_TRANSITIONS' do
    it 'defines valid transitions from draft' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS['draft']).to contain_exactly('pending', 'cancelled')
    end

    it 'defines valid transitions from pending' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS['pending']).to contain_exactly('processing', 'cancelled')
    end

    it 'defines valid transitions from processing' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS['processing']).to contain_exactly(
        'paid', 'partially_paid', 'failed'
      )
    end

    it 'defines valid transitions from partially_paid' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS['partially_paid']).to contain_exactly('paid')
    end

    it 'defines terminal status for paid' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS['paid']).to be_empty
    end

    it 'defines valid transitions from failed' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS['failed']).to contain_exactly('draft')
    end

    it 'defines terminal status for cancelled' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS['cancelled']).to be_empty
    end

    it 'is frozen' do
      expect(PayrollConstants::VALID_STATUS_TRANSITIONS).to be_frozen
      PayrollConstants::VALID_STATUS_TRANSITIONS.each_value do |transitions|
        expect(transitions).to be_frozen
      end
    end
  end

  describe '.valid_status_transition?' do
    context 'with valid transitions' do
      it 'allows draft to pending' do
        expect(described_class.valid_status_transition?('draft', 'pending')).to be true
      end

      it 'allows draft to cancelled' do
        expect(described_class.valid_status_transition?('draft', 'cancelled')).to be true
      end

      it 'allows pending to processing' do
        expect(described_class.valid_status_transition?('pending', 'processing')).to be true
      end

      it 'allows processing to paid' do
        expect(described_class.valid_status_transition?('processing', 'paid')).to be true
      end

      it 'allows processing to partially_paid' do
        expect(described_class.valid_status_transition?('processing', 'partially_paid')).to be true
      end

      it 'allows partially_paid to paid' do
        expect(described_class.valid_status_transition?('partially_paid', 'paid')).to be true
      end

      it 'allows failed to draft' do
        expect(described_class.valid_status_transition?('failed', 'draft')).to be true
      end
    end

    context 'with invalid transitions' do
      it 'prevents draft to paid' do
        expect(described_class.valid_status_transition?('draft', 'paid')).to be false
      end

      it 'prevents draft to processing' do
        expect(described_class.valid_status_transition?('draft', 'processing')).to be false
      end

      it 'prevents pending to paid' do
        expect(described_class.valid_status_transition?('pending', 'paid')).to be false
      end

      it 'prevents paid to processing' do
        expect(described_class.valid_status_transition?('paid', 'processing')).to be false
      end

      it 'prevents paid to any status (terminal)' do
        expect(described_class.valid_status_transition?('paid', 'draft')).to be false
        expect(described_class.valid_status_transition?('paid', 'pending')).to be false
        expect(described_class.valid_status_transition?('paid', 'processing')).to be false
      end

      it 'prevents cancelled to any status (terminal)' do
        expect(described_class.valid_status_transition?('cancelled', 'draft')).to be false
        expect(described_class.valid_status_transition?('cancelled', 'pending')).to be false
      end
    end

    context 'with unknown statuses' do
      it 'returns false for unknown from status' do
        expect(described_class.valid_status_transition?('unknown', 'pending')).to be false
      end

      it 'returns false for unknown to status' do
        expect(described_class.valid_status_transition?('draft', 'unknown')).to be false
      end
    end
  end

  describe 'usage in model' do
    let(:test_model_class) do
      Class.new do
        include ActiveModel::Model
        include PayrollConstants

        attr_accessor :status, :payee_type

        validates :status, inclusion: { in: PayrollConstants::VALID_PAYROLL_STATUSES }
        validates :payee_type, inclusion: { in: PayrollConstants::VALID_PAYEE_TYPES }

        def self.name
          'TestModel'
        end
      end
    end

    let(:model) { test_model_class.new }

    context 'with valid values' do
      it 'validates status' do
        model.status = 'draft'
        model.payee_type = 'employee'

        expect(model).to be_valid
      end

      it 'validates all payroll statuses' do
        PayrollConstants::VALID_PAYROLL_STATUSES.each do |status|
          model.status = status
          model.payee_type = 'employee'
          expect(model).to be_valid, "Expected #{status} to be valid"
        end
      end

      it 'validates all payee types' do
        model.status = 'draft'

        PayrollConstants::VALID_PAYEE_TYPES.each do |type|
          model.payee_type = type
          expect(model).to be_valid, "Expected #{type} to be valid"
        end
      end
    end

    context 'with invalid values' do
      it 'invalidates unknown status' do
        model.status = 'invalid_status'
        model.payee_type = 'employee'

        expect(model).not_to be_valid
        expect(model.errors[:status]).to be_present
      end

      it 'invalidates unknown payee type' do
        model.status = 'draft'
        model.payee_type = 'invalid_type'

        expect(model).not_to be_valid
        expect(model.errors[:payee_type]).to be_present
      end
    end
  end

  describe 'constant immutability' do
    it 'prevents modification of PAYROLL_STATUSES' do
      expect do
        PayrollConstants::PAYROLL_STATUSES[:new_status] = 'new'
      end.to raise_error(FrozenError)
    end

    it 'prevents modification of VALID_PAYROLL_STATUSES' do
      expect do
        PayrollConstants::VALID_PAYROLL_STATUSES << 'new_status'
      end.to raise_error(FrozenError)
    end

    it 'prevents modification of status transitions' do
      expect do
        PayrollConstants::VALID_STATUS_TRANSITIONS['draft'] << 'new_status'
      end.to raise_error(FrozenError)
    end
  end

  describe 'completeness' do
    it 'has transitions defined for all statuses' do
      PayrollConstants::VALID_PAYROLL_STATUSES.each do |status|
        expect(PayrollConstants::VALID_STATUS_TRANSITIONS).to have_key(status),
                                                              "Expected transitions for status: #{status}"
      end
    end

    it 'has all transition targets be valid statuses' do
      PayrollConstants::VALID_STATUS_TRANSITIONS.each do |from_status, to_statuses|
        to_statuses.each do |to_status|
          expect(PayrollConstants::VALID_PAYROLL_STATUSES).to include(to_status),
                                                              "Invalid transition target #{to_status} from #{from_status}"
        end
      end
    end
  end
end
