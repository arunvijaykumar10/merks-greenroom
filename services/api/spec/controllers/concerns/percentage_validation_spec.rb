require 'rails_helper'

RSpec.describe PercentageValidation do
  let(:test_class) do
    Class.new do
      include PercentageValidation

      attr_accessor :engagement

      def initialize(engagement)
        @engagement = engagement
      end

      private

      def get_engagement_for_validation
        @engagement
      end
    end
  end

  let(:payee) { create(:payee) }
  let(:engagement) { create(:internal_payee_engagement, payee: payee) }
  let(:trust_config) { create(:payee_child_trust_config, internal_payee_engagement: engagement, trust_percentage: 10) }
  let(:validator) { test_class.new(engagement) }

  describe '#validate_percentage_sum' do
    context 'when no representatives exist' do
      it 'returns nil' do
        expect(validator.send(:validate_percentage_sum)).to be_nil
      end
    end

    context 'when multiple representatives have authorization' do
      let!(:payee1) { create(:payee) }
      let!(:payee2) { create(:payee) }

      before do
        rep1 = build(:representative, internal_payee_engagement: engagement, check_authorization_received: true,
                                      payee: payee1)
        rep2 = build(:representative, internal_payee_engagement: engagement, check_authorization_received: true,
                                      payee: payee2)
        rep1.save(validate: false)
        rep2.save(validate: false)
      end

      it 'returns error for multiple authorized representatives' do
        result = validator.send(:validate_percentage_sum)
        expect(result).to eq('Only one representative can have authorization received')
      end
    end

    context 'when one representative has authorization' do
      let!(:payee1) { create(:payee) }
      let!(:payee2) { create(:payee) }
      let!(:authorized_rep) do
        create(:representative, internal_payee_engagement: engagement, check_authorization_received: true,
                                fee_rehearsal_percentage: 50, fee_performance_percentage: 50, payee: payee1)
      end
      let!(:other_rep) do
        create(:representative, internal_payee_engagement: engagement, check_authorization_received: false,
                                fee_rehearsal_percentage: 20, fee_performance_percentage: 15, payee: payee2)
      end

      before do
        trust_config
      end

      it 'updates authorized representative with remaining percentage' do
        result = validator.send(:validate_percentage_sum)

        authorized_rep.reload
        expect(authorized_rep.fee_rehearsal_percentage.to_f).to eq(70.0) # 100 - 10 (trust) - 20 (other)
        expect(authorized_rep.fee_performance_percentage.to_f).to eq(75.0) # 100 - 10 (trust) - 15 (other)
        expect(result).to be_nil
      end

      context 'when trust and other representatives exceed 100%' do
        let!(:other_rep) do
          create(:representative, internal_payee_engagement: engagement, check_authorization_received: false,
                                  fee_rehearsal_percentage: 95, fee_performance_percentage: 80, payee: payee2)
        end

        it 'returns error for rehearsal percentage exceeding 100%' do
          result = validator.send(:validate_percentage_sum)
          expect(result).to include('Trust and other representatives rehearsal percentages exceed 100')
        end
      end
    end

    context 'when no representative has authorization' do
      let!(:payee1) { create(:payee) }
      let!(:payee2) { create(:payee) }
      let!(:rep1) do
        create(:representative, internal_payee_engagement: engagement, check_authorization_received: false,
                                fee_rehearsal_percentage: 50, fee_performance_percentage: 40, payee: payee1)
      end
      let!(:rep2) do
        create(:representative, internal_payee_engagement: engagement, check_authorization_received: false,
                                fee_rehearsal_percentage: 30, fee_performance_percentage: 35, payee: payee2)
      end

      before do
        trust_config
      end

      it 'validates normal percentage limits' do
        result = validator.send(:validate_percentage_sum)
        expect(result).to be_nil
      end

      context 'when percentages exceed 100%' do
        let!(:rep2) do
          create(:representative, internal_payee_engagement: engagement, check_authorization_received: false,
                                  fee_rehearsal_percentage: 85, fee_performance_percentage: 35, payee: payee2)
        end

        it 'returns error for exceeding 100%' do
          result = validator.send(:validate_percentage_sum)
          expect(result).to include('Sum of trust percentage and representatives rehearsal percentages must not be greater than 100')
        end
      end
    end
  end
end
