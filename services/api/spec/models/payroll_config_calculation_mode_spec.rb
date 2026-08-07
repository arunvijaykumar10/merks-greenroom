require 'rails_helper'

RSpec.describe PayrollConfig, type: :model do
  describe 'calculation modes' do
    let(:payroll_config) { build(:payroll_config) }

    describe 'validations' do
      it { is_expected.to validate_inclusion_of(:calculation_mode).in_array(PayrollConfig::CALCULATION_MODES) }
    end

    describe 'constants' do
      it 'defines calculation modes' do
        expect(PayrollConfig::CALCULATION_MODES).to eq(%w[same_week in_arrears])
      end
    end

    describe '#same_week?' do
      it 'returns true when calculation_mode is same_week' do
        payroll_config.calculation_mode = 'same_week'
        expect(payroll_config.same_week?).to be true
      end

      it 'returns false when calculation_mode is in_arrears' do
        payroll_config.calculation_mode = 'in_arrears'
        expect(payroll_config.same_week?).to be false
      end
    end

    describe '#in_arrears?' do
      it 'returns true when calculation_mode is in_arrears' do
        payroll_config.calculation_mode = 'in_arrears'
        expect(payroll_config.in_arrears?).to be true
      end

      it 'returns false when calculation_mode is same_week' do
        payroll_config.calculation_mode = 'same_week'
        expect(payroll_config.in_arrears?).to be false
      end

      it 'returns true when calculation_mode is nil (default)' do
        payroll_config.calculation_mode = nil
        expect(payroll_config.in_arrears?).to be true
      end
    end
  end
end
