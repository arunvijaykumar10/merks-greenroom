# frozen_string_literal: true

require 'rails_helper'

RSpec.describe CompanyUnionTransition, type: :model do
  RETURNS_FALSE = 'returns false'

  let(:company) { create(:company) }

  describe 'associations' do
    it { is_expected.to belong_to(:company) }
  end

  describe 'validations' do
    subject { build(:company_union_transition) }

    it { is_expected.to validate_presence_of(:status) }
    it { is_expected.to validate_inclusion_of(:status).in_array(%w[pending complete stable]) }
    it { is_expected.to validate_inclusion_of(:target_union).in_array([true, false]) }
    it { is_expected.to validate_presence_of(:effective_start_date) }

    context 'effective dates validation' do
      it 'is valid when effective_end_date is after effective_start_date' do
        transition = build(:company_union_transition,
                           effective_start_date: Date.current,
                           effective_end_date: Date.current + 30.days)
        expect(transition).to be_valid
      end

      it 'is invalid when effective_end_date is before effective_start_date' do
        transition = build(:company_union_transition,
                           effective_start_date: Date.current,
                           effective_end_date: Date.current - 1.day)
        expect(transition).not_to be_valid
        expect(transition.errors[:effective_end_date]).to include('must be on or after effective start date')
      end

      it 'is valid when effective_end_date is nil' do
        transition = build(:company_union_transition,
                           effective_start_date: Date.current,
                           effective_end_date: nil)
        expect(transition).to be_valid
      end
    end
  end

  describe 'scopes' do
    let!(:pending_transition) { create(:company_union_transition, :pending, company: company) }
    let!(:complete_transition) { create(:company_union_transition, :complete, company: company) }
    let!(:stable_transition) { create(:company_union_transition, :stable, company: company) }

    describe '.pending' do
      it 'returns only pending transitions' do
        expect(described_class.pending).to include(pending_transition)
        expect(described_class.pending).not_to include(complete_transition)
        expect(described_class.pending).not_to include(stable_transition)
      end
    end

    describe '.complete' do
      it 'returns only complete transitions' do
        expect(described_class.complete).to include(complete_transition)
        expect(described_class.complete).not_to include(pending_transition)
        expect(described_class.complete).not_to include(stable_transition)
      end
    end

    describe '.stable' do
      it 'returns only stable transitions (excluding discarded)' do
        # Stable transition has discarded_at set, so it won't appear in kept scope
        expect(described_class.kept.stable).to be_empty
      end
    end

    describe '.active' do
      it 'returns pending and complete transitions' do
        active = described_class.active
        expect(active).to include(pending_transition)
        expect(active).to include(complete_transition)
        expect(active).not_to include(stable_transition)
      end
    end

    describe '.for_company' do
      let(:other_company) { create(:company) }
      let!(:other_transition) { create(:company_union_transition, company: other_company) }

      it 'returns transitions for specified company' do
        transitions = described_class.for_company(company.id)
        expect(transitions).to include(pending_transition)
        expect(transitions).not_to include(other_transition)
      end
    end
  end

  describe 'status predicates' do
    describe '#pending?' do
      it 'returns true for pending status' do
        transition = build(:company_union_transition, :pending)
        expect(transition.pending?).to be true
      end

      it RETURNS_FALSE do
        transition = build(:company_union_transition, :complete)
        expect(transition.pending?).to be false
      end
    end

    describe '#complete?' do
      it 'returns true for complete status' do
        transition = build(:company_union_transition, :complete)
        expect(transition.complete?).to be true
      end

      it RETURNS_FALSE do
        transition = build(:company_union_transition, :pending)
        expect(transition.complete?).to be false
      end
    end

    describe '#stable?' do
      it 'returns true for stable status' do
        transition = build(:company_union_transition, :stable)
        expect(transition.stable?).to be true
      end

      it RETURNS_FALSE do
        transition = build(:company_union_transition, :pending)
        expect(transition.stable?).to be false
      end
    end
  end

  describe 'direction predicates' do
    describe '#transitioning_to_union?' do
      it 'returns true when target_union is true' do
        transition = build(:company_union_transition, :to_union)
        expect(transition.transitioning_to_union?).to be true
      end

      it RETURNS_FALSE do
        transition = build(:company_union_transition, :to_non_union)
        expect(transition.transitioning_to_union?).to be false
      end
    end

    describe '#transitioning_to_non_union?' do
      it 'returns true when target_union is false' do
        transition = build(:company_union_transition, :to_non_union)
        expect(transition.transitioning_to_non_union?).to be true
      end

      it 'when target_union is true' do
        transition = build(:company_union_transition, :to_union)
        expect(transition.transitioning_to_non_union?).to be false
      end
    end
  end

  describe '#mark_complete!' do
    it 'changes status from pending to complete' do
      transition = create(:company_union_transition, :pending)
      transition.mark_complete!
      expect(transition.reload.status).to eq('complete')
    end

    it 'does not discard the record' do
      transition = create(:company_union_transition, :pending)
      transition.mark_complete!
      expect(transition.reload.discarded?).to be false
    end
  end

  describe '#finalize!' do
    let(:transition) { create(:company_union_transition, :complete) }

    it 'changes status to stable' do
      transition.finalize!
      expect(transition.reload.status).to eq('stable')
    end

    it 'discards the record' do
      transition.finalize!
      expect(transition.reload.discarded?).to be true
    end
  end

  describe '#complete!' do
    it 'is an alias for finalize!' do
      transition = create(:company_union_transition, :pending)
      expect(transition.method(:complete!)).to eq(transition.method(:finalize!))
    end
  end

  describe '#currently_effective?' do
    context 'when today is within effective date range' do
      it 'returns true' do
        transition = create(:company_union_transition,
                            effective_start_date: Date.current - 5.days,
                            effective_end_date: Date.current + 5.days)
        expect(transition.currently_effective?).to be true
      end
    end

    context 'when today is before effective start date' do
      it RETURNS_FALSE do
        transition = create(:company_union_transition,
                            effective_start_date: Date.current + 5.days,
                            effective_end_date: Date.current + 10.days)
        expect(transition.currently_effective?).to be false
      end
    end

    context 'when today is after effective end date' do
      it RETURNS_FALSE do
        transition = create(:company_union_transition,
                            effective_start_date: Date.current - 10.days,
                            effective_end_date: Date.current - 1.day)
        expect(transition.currently_effective?).to be false
      end
    end

    context 'when effective_end_date is nil' do
      it RETURNS_FALSE do
        transition = create(:company_union_transition,
                            effective_start_date: Date.current,
                            effective_end_date: nil)
        expect(transition.currently_effective?).to be false
      end
    end
  end

  describe '#covers_date?' do
    let(:transition) do
      create(:company_union_transition,
             effective_start_date: Date.new(2026, 1, 1),
             effective_end_date: Date.new(2026, 1, 31))
    end

    it 'returns true for date within range' do
      expect(transition.covers_date?(Date.new(2026, 1, 15))).to be true
    end

    it 'returns true for effective_start_date' do
      expect(transition.covers_date?(Date.new(2026, 1, 1))).to be true
    end

    it 'returns true for effective_end_date' do
      expect(transition.covers_date?(Date.new(2026, 1, 31))).to be true
    end

    it 'for date before range' do
      expect(transition.covers_date?(Date.new(2025, 12, 31))).to be false
    end

    it 'for date after range' do
      expect(transition.covers_date?(Date.new(2026, 2, 1))).to be false
    end
  end

  describe 'soft delete with Discard' do
    let(:transition) { create(:company_union_transition) }

    it 'can be discarded' do
      transition.discard
      expect(transition.discarded?).to be true
    end

    it 'is excluded from kept scope when discarded' do
      transition.discard
      expect(described_class.kept).not_to include(transition)
    end

    it 'is included in discarded scope when discarded' do
      transition.discard
      expect(described_class.discarded).to include(transition)
    end
  end
end
