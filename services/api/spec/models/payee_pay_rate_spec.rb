require 'rails_helper'

RSpec.describe PayeePayRate, type: :model do
  let(:internal_payee_engagement) { create(:internal_payee_engagement) }
  let(:payee_pay_rate) { create(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement) }

  describe 'validations' do
    describe 'classification' do
      it 'allows valid enum values' do
        payee_pay_rate.classification = 'default'
        expect(payee_pay_rate).to be_valid

        payee_pay_rate.classification = 'other'
        expect(payee_pay_rate).to be_valid
      end
    end

    describe 'single_default_per_engagement' do
      it 'allows first default pay rate' do
        payee_pay_rate.classification = 'default'
        expect(payee_pay_rate).to be_valid
      end

      it 'prevents multiple default pay rates for same engagement' do
        create(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement, classification: 'default')

        new_rate = build(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement,
                                          classification: 'default')
        expect(new_rate).not_to be_valid
        expect(new_rate.errors[:classification]).to include('already has a default pay rate for this engagement')
      end

      it 'allows multiple other pay rates' do
        create(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement, classification: 'other')

        new_rate = build(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement, classification: 'other')
        expect(new_rate).to be_valid
      end
    end

    describe 'validate_pay_rates_count_limit' do
      it 'allows up to 10 pay rates' do
        9.times { create(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement) }

        new_rate = build(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement)
        expect(new_rate).to be_valid
      end

      it 'prevents more than 10 pay rates' do
        10.times { create(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement) }

        new_rate = build(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement)
        expect(new_rate).not_to be_valid
        expect(new_rate.errors[:base]).to include('cannot exceed 10 pay rates per engagement')
      end

      it 'skips validation for updates' do
        10.times { create(:payee_pay_rate, internal_payee_engagement: internal_payee_engagement) }
        existing_rate = internal_payee_engagement.payee_pay_rates.first

        existing_rate.amount = 200.0
        expect(existing_rate).to be_valid
      end
    end
  end

  describe '#mandatory_fields?' do
    it 'returns true when all required fields are present' do
      payee_pay_rate.update!(
        amount: 100.0,
        period: 'hourly',
        cost_code: 'CC001',
        earning_code: 'EC001'
      )

      expect(payee_pay_rate.mandatory_fields?).to be true
    end

    it 'returns false when amount is missing' do
      payee_pay_rate.update!(
        amount: nil,
        period: 'hourly',
        cost_code: 'CC001',
        earning_code: 'EC001'
      )

      expect(payee_pay_rate.mandatory_fields?).to be false
    end
  end
end
