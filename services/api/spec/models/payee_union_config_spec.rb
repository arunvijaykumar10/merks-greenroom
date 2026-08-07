require 'rails_helper'

RSpec.describe PayeeUnionConfig, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:internal_payee_engagement) }
    it { is_expected.to belong_to(:union_association).optional }
  end

  describe 'soft delete' do
    let(:config) { create(:payee_union_config) }

    it 'can be discarded' do
      config.discard
      expect(config).to be_discarded
    end

    it 'can be undiscarded' do
      config.discard
      config.undiscard
      expect(config).not_to be_discarded
    end
  end

  describe 'validations' do
    describe 'union_code_in_department' do
      let(:union) { create(:union, code: 'ABC') }

      context 'when union is present' do
        it 'is valid when department includes union code' do
          config = build(:payee_union_config, union_association: union, department: 'ABC Department')
          expect(config).to be_valid
        end

        it 'is invalid when department does not include union code' do
          config = build(:payee_union_config, union_association: union, department: 'XYZ Department')
          expect(config).not_to be_valid
          expect(config.errors[:department]).to include('must include union code')
        end

        it 'is invalid when department is nil' do
          config = build(:payee_union_config, union_association: union, department: nil)
          expect(config).not_to be_valid
          expect(config.errors[:department]).to include('must include union code')
        end
      end

      context 'when union is not present' do
        it 'is valid regardless of department' do
          config = build(:payee_union_config, union_association: nil, department: 'Any Department')
          expect(config).to be_valid
        end
      end
    end

    describe 'required_fields_for_union_member' do
      context 'when is_union_member is true' do
        let(:config) { build(:payee_union_config, is_union_member: true, union_association: nil, job_title_id: 1) }

        it 'requires union to be present' do
          expect(config.mandatory_fields?).to be false
        end

        it 'is valid with union present' do
          config.union_association = create(:union)
          expect(config.mandatory_fields?).to be true
        end
      end

      context 'when is_union_member is false' do
        let(:config) { build(:payee_union_config, is_union_member: false, union_association: nil, job_title_id: 1) }

        it 'does not require union' do
          expect(config.mandatory_fields?).to be true
        end
      end
    end
  end

  describe 'factory traits' do
    it 'creates union member with union' do
      config = create(:payee_union_config, :union_member)
      expect(config.is_union_member).to be true
      expect(config.union_association).to be_present
    end

    it 'creates non-union member without union' do
      config = create(:payee_union_config, :non_union_member)
      expect(config.is_union_member).to be false
      expect(config.union_association).to be_nil
    end
  end
end
