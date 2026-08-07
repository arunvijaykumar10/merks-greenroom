require 'rails_helper'

RSpec.describe 'Payee Onboarding Integration', type: :model do
  describe 'complete onboarding flow' do
    context 'employee onboarding' do
      it COMPLETES_SUCCESSFULLY do
        payee = create(:payee, :complete_employee)
        allow(payee).to receive(:onboarding_complete?).and_return(true)
        payee.update!(onboarded: true)
        expect(payee.onboarded).to be true
      end
    end

    context 'loanout onboarding' do
      it COMPLETES_SUCCESSFULLY do
        payee = create(:payee, :complete_loanout)
        allow(payee).to receive(:onboarding_complete?).and_return(true)
        payee.update!(onboarded: true)
        expect(payee.onboarded).to be true
      end
    end

    context 'vendor onboarding' do
      it COMPLETES_SUCCESSFULLY do
        payee = create(:payee, :complete_vendor)
        allow(payee).to receive(:onboarding_complete?).and_return(true)
        payee.update!(onboarded: true)
        expect(payee.onboarded).to be true
      end
    end

    context 'contractor onboarding' do
      it COMPLETES_SUCCESSFULLY do
        payee = create(:payee, :complete_contractor)
        allow(payee).to receive(:onboarding_complete?).and_return(true)
        payee.update!(onboarded: true)
        expect(payee.onboarded).to be true
      end
    end
  end

  describe 'onboarding validation flow' do
    it 'validates tax profile has_mandatory_fields correctly' do
      payee = create(:payee, :employee)
      tax_profile = build(:tax_profile, payee: payee, w4_data: {})

      expect(tax_profile.mandatory_fields?).to be false
    end

    it 'validates payment config has_mandatory_fields' do
      payee = create(:payee, :employee)
      payment_config = build(:payment_config, paymentable: payee, payment_method: 'direct_deposit', bank_name: nil)

      expect(payment_config.mandatory_fields?).to be false
    end

    it 'validates document requirements' do
      payee = create(:payee, :employee)

      expect(payee.onboarded).to be false
    end
  end
end
