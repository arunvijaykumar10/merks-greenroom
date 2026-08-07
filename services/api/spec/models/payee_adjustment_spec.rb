require 'rails_helper'

RSpec.describe PayeeAdjustment, type: :model do
  let(:engagement) { create(:internal_payee_engagement) }
  let(:adjustment) { create(:payee_adjustment, internal_payee_engagement: engagement) }

  describe 'associations' do
    it { is_expected.to belong_to(:internal_payee_engagement) }
  end

  describe '#mandatory_fields?' do
    context 'when all mandatory fields are present' do
      before do
        adjustment.update(
          adjustment_type: 'bonus',
          amount: 100.0,
          frequency: 'one_time',
          category: 'performance'
        )
      end

      it 'returns true' do
        expect(adjustment.mandatory_fields?).to be true
      end
    end

    context 'when mandatory fields are missing' do
      let(:adjustment) do
        build(:payee_adjustment, internal_payee_engagement: engagement, adjustment_type: nil, amount: nil,
                                 frequency: nil)
      end

      it 'returns false' do
        expect(adjustment.mandatory_fields?).to be false
      end
    end
  end

  describe 'validations' do
    describe 'validate_payee_type' do
      it 'is valid when payee type is employee' do
        payee = create(:payee, :employee)
        engagement = create(:internal_payee_engagement, payee: payee)
        adjustment = build(:payee_adjustment, internal_payee_engagement: engagement)
        expect(adjustment).to be_valid
      end

      it 'is valid when payee type is loanout' do
        payee = create(:payee, :loanout)
        engagement = create(:internal_payee_engagement, payee: payee)
        adjustment = build(:payee_adjustment, internal_payee_engagement: engagement)
        expect(adjustment).to be_valid
      end

      it 'is invalid when payee type is contractor' do
        payee = create(:payee, :contractor)
        engagement = build(:internal_payee_engagement, payee: payee)
        adjustment = build(:payee_adjustment, internal_payee_engagement: engagement)
        expect(adjustment).not_to be_valid
        expect(adjustment.errors[:base]).to include(PAYEE_ADJUSTMENT_TYPE_ERROR)
      end

      it 'is invalid when payee type is vendor' do
        payee = create(:payee, :vendor)
        engagement = build(:internal_payee_engagement, payee: payee)
        adjustment = build(:payee_adjustment, internal_payee_engagement: engagement)
        expect(adjustment).not_to be_valid
        expect(adjustment.errors[:base]).to include(PAYEE_ADJUSTMENT_TYPE_ERROR)
      end

      it 'is invalid when internal_payee_engagement is nil' do
        adjustment = build(:payee_adjustment, internal_payee_engagement: nil)
        expect(adjustment).not_to be_valid
        expect(adjustment.errors[:base]).to include(PAYEE_ADJUSTMENT_TYPE_ERROR)
      end
    end
  end
end
