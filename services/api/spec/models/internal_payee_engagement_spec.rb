require 'rails_helper'

RSpec.describe InternalPayeeEngagement, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payee) }
    it { is_expected.to have_one(:payee_union_config) }
    it { is_expected.to have_one(:union).through(:payee_union_config) }
    it { is_expected.to have_many(:representatives) }
    it { is_expected.to have_many(:payee_pay_rates) }
    it { is_expected.to have_many(:payee_adjustments) }
    it { is_expected.to have_one(:payee_child_trust_config) }
  end

  describe 'discard callbacks' do
    let(:payee) { create(:payee, :employee) }
    let(:engagement) { create(:internal_payee_engagement, payee: payee) }
    let(:mocked_associations) do
      {
        payee_union_config: double('PayeeUnionConfig'),
        payee_child_trust_config: double('PayeeChildTrustConfig'),
        representatives: double('Representatives'),
        payee_pay_rates: double('PayeePayRates'),
        payee_adjustments: double('PayeeAdjustments')
      }
    end

    before do
      mocked_associations.each do |association, mock|
        allow(engagement).to receive(association).and_return(mock)
      end
    end

    describe '#discard_associations' do
      it 'discards associated records when engagement is discarded' do
        mocked_associations[:payee_union_config].tap { |m| expect(m).to receive(:discard) }
        mocked_associations[:payee_child_trust_config].tap { |m| expect(m).to receive(:discard) }

        %i[representatives payee_pay_rates payee_adjustments].each do |assoc|
          mocked_associations[assoc].tap do |m|
            expect(m).to receive(:without_discarded).and_return([double(discard: true)])
          end
        end

        engagement.discard
      end
    end

    describe '#undiscard_associations' do
      it 'undiscards associated records when engagement is undiscarded' do
        # Setup discard behavior
        mocked_associations.each_value { |m| allow(m).to receive(:discard) }
        %i[representatives payee_pay_rates payee_adjustments].each do |assoc|
          allow(mocked_associations[assoc]).to receive(:without_discarded).and_return([double(discard: true)])
        end

        engagement.discard

        # Test undiscard behavior
        expect(mocked_associations[:payee_union_config]).to receive(:undiscard)
        expect(mocked_associations[:payee_child_trust_config]).to receive(:undiscard)

        %i[representatives payee_pay_rates payee_adjustments].each do |assoc|
          allow(mocked_associations[assoc]).to receive(:discarded).and_return([double(undiscard: true)])
        end

        engagement.undiscard
      end
    end
  end

  describe '#mandatory_fields?' do
    let(:engagement) { create(:internal_payee_engagement) }
    let(:union_config) { double('union_config', mandatory_fields?: true) }
    let(:pay_rate) { double('pay_rate', mandatory_fields?: true) }
    let(:representative) { double('representative', mandatory_fields?: true) }
    let(:adjustment) { double('adjustment', mandatory_fields?: true) }

    before do
      allow(engagement).to receive_messages(payee_union_config: union_config,
                                            payee_pay_rates: double(includes: double(exists?: true, all?: true)), representatives: double(includes: double(empty?: true)), payee_adjustments: double(includes: double(empty?: true)))
    end

    it 'returns true when all mandatory fields are present' do
      expect(engagement.mandatory_fields?).to be true
    end

    it 'returns false when union config mandatory fields are missing' do
      allow(union_config).to receive(:mandatory_fields?).and_return(false)
      expect(engagement.mandatory_fields?).to be false
    end
  end

  describe 'validations' do
    describe 'validate_payee_type' do
      it 'is valid when payee type is employee' do
        payee = create(:payee, :employee)
        engagement = build(:internal_payee_engagement, payee: payee)
        expect(engagement).to be_valid
      end

      it 'is valid when payee type is loanout' do
        payee = create(:payee, :loanout)
        engagement = build(:internal_payee_engagement, payee: payee)
        expect(engagement).to be_valid
      end

      it 'is invalid when payee type is contractor' do
        payee = create(:payee, :contractor)
        engagement = build(:internal_payee_engagement, payee: payee)
        expect(engagement).not_to be_valid
        expect(engagement.errors[:payee]).to include(ENGAGEMENT_PAYEE_TYPE_ERROR)
      end

      it 'is invalid when payee type is vendor' do
        payee = create(:payee, :vendor)
        engagement = build(:internal_payee_engagement, payee: payee)
        expect(engagement).not_to be_valid
        expect(engagement.errors[:payee]).to include(ENGAGEMENT_PAYEE_TYPE_ERROR)
      end

      it 'is invalid when payee is nil' do
        engagement = build(:internal_payee_engagement, payee: nil)
        expect(engagement).not_to be_valid
        expect(engagement.errors[:payee]).to include(ENGAGEMENT_PAYEE_TYPE_ERROR)
      end
    end
  end
end
