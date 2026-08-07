require 'rails_helper'

RSpec.describe Representative, type: :model do
  let(:payee) { create(:payee, :employee) }
  let(:engagement) { create(:internal_payee_engagement, payee: payee) }
  let(:representative) { create(:representative, internal_payee_engagement: engagement, payee: payee) }

  describe 'associations' do
    it { is_expected.to belong_to(:internal_payee_engagement) }
  end

  describe '#mandatory_fields?' do
    context 'when all mandatory fields are present' do
      before do
        representative.update(
          email: 'rep@example.com',
          representative_type: 'agent',
          authorized_to_act: true,
          check_authorization_received: true,
          fee_rehearsal_percentage: 10.0,
          fee_performance_percentage: 15.0
        )
      end

      it 'returns true' do
        expect(representative.mandatory_fields?).to be true
      end
    end

    context 'when mandatory fields are missing' do
      before do
        representative.update(
          email: nil,
          representative_type: nil,
          authorized_to_act: nil,
          check_authorization_received: nil,
          fee_rehearsal_percentage: nil,
          fee_performance_percentage: nil
        )
      end

      it 'returns false' do
        expect(representative.mandatory_fields?).to be false
      end
    end
  end
end
