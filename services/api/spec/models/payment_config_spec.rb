require 'rails_helper'

RSpec.describe PaymentConfig, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:paymentable) }
    it { is_expected.to have_one(:mailing_address) }
    it { is_expected.to have_many(:addresses) }
  end

  describe 'mandatory_fields?' do
    context 'when payment method is direct_deposit' do
      let(:payment_config) { build(:payment_config, payment_method: 'direct_deposit') }

      it 'returns true when all required fields are present' do
        expect(payment_config.mandatory_fields?).to be true
      end

      it 'returns false when bank_name is missing' do
        payment_config.bank_name = nil
        expect(payment_config.mandatory_fields?).to be false
      end

      it 'returns false when routing_number is missing' do
        payment_config.routing_number = nil
        expect(payment_config.mandatory_fields?).to be false
      end

      it 'returns false when bank_account_number is missing' do
        payment_config.bank_account_number = nil
        expect(payment_config.mandatory_fields?).to be false
      end

      it 'returns false when account_holder_name is missing' do
        payment_config.account_holder_name = nil
        expect(payment_config.mandatory_fields?).to be false
      end
    end

    context 'when payment method is check' do
      let(:payment_config) { create(:payment_config, :check_payment) }

      it 'returns true when mailing_address has mandatory fields' do
        expect(payment_config.mandatory_fields?).to be true
      end

      it 'returns nil when mailing_address is missing' do
        payment_config.addresses.destroy_all
        expect(payment_config.mandatory_fields?).to be_nil
      end

      it "returns false when mailing_address doesn't have mandatory fields" do
        payment_config.mailing_address.update(address_line_1: nil)
        expect(payment_config.mandatory_fields?).to be false
      end
    end

    context 'when payment method is not present' do
      let(:payment_config) { build(:payment_config, payment_method: nil) }

      it 'returns false' do
        expect(payment_config.mandatory_fields?).to be false
      end
    end

    context 'when payment method is invalid' do
      let(:payment_config) { build(:payment_config, payment_method: 'invalid') }

      it 'returns false' do
        expect(payment_config.mandatory_fields?).to be false
      end
    end
  end
end
