require 'rails_helper'

RSpec.describe PayrollRun, type: :model do
  describe 'adjustment functionality' do
    let(:company) { create(:company) }
    let(:payroll_config) { create(:payroll_config, company: company) }
    let(:payroll_run) do
      run = build(:payroll_run, company: company, payroll_config: payroll_config, status: 'paid')
      run.save(validate: false)
      run
    end

    describe 'associations' do
      it { is_expected.to belong_to(:adjusts_for).class_name('PayrollRun').optional }
      it { is_expected.to have_many(:adjustment_runs).class_name('PayrollRun').with_foreign_key('adjusts_for_id') }
    end

    describe '#adjustment_run?' do
      it 'returns true when is_adjustment_run is true' do
        payroll_run.is_adjustment_run = true
        expect(payroll_run.adjustment_run?).to be true
      end

      it 'returns false when is_adjustment_run is false' do
        payroll_run.is_adjustment_run = false
        expect(payroll_run.adjustment_run?).to be false
      end
    end

    describe '#can_be_adjusted?' do
      context 'with same_week calculation mode' do
        before { payroll_config.update!(calculation_mode: 'same_week') }

        it 'returns true when payroll is processed' do
          payroll_run.update!(status: 'paid')
          expect(payroll_run.can_be_adjusted?).to be true
        end

        it 'returns false when payroll is not processed' do
          payroll_run.update!(status: 'draft')
          expect(payroll_run.can_be_adjusted?).to be false
        end
      end

      context 'with in_arrears calculation mode' do
        before { payroll_config.update!(calculation_mode: 'in_arrears') }

        it 'returns false even when processed' do
          payroll_run.update!(status: 'paid')
          expect(payroll_run.can_be_adjusted?).to be false
        end
      end
    end

    describe '#locked?' do
      context 'with in_arrears calculation mode' do
        before { payroll_config.update!(calculation_mode: 'in_arrears') }

        it 'returns true when payroll is processed' do
          payroll_run.update!(status: 'paid')
          expect(payroll_run.locked?).to be true
        end

        it 'returns false when payroll is not processed' do
          payroll_run.update!(status: 'draft')
          expect(payroll_run.locked?).to be false
        end
      end

      context 'with same_week calculation mode' do
        before { payroll_config.update!(calculation_mode: 'same_week') }

        it 'returns false even when processed' do
          payroll_run.update!(status: 'paid')
          expect(payroll_run.locked?).to be false
        end
      end
    end
  end
end
