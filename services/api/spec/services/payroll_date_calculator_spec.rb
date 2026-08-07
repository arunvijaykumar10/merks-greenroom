require 'rails_helper'

RSpec.describe PayrollDateCalculator do
  let(:company) { instance_double(Company) }
  let(:payroll_runs) { instance_double(ActiveRecord::Relation) }
  let(:config) { instance_double(PayrollConfig) }

  before do
    allow(company).to receive_messages(payroll_config: config, payroll_runs: payroll_runs)
    allow(payroll_runs).to receive(:order).with(:period_end_date).and_return(payroll_runs)
  end

  describe '.calculate_next_period' do
    context 'when no payroll config' do
      let(:config) { nil }

      it 'returns nil' do
        expect(described_class.calculate_next_period(company)).to be_nil
      end
    end

    context 'when config has no frequency' do
      before do
        allow(config).to receive(:frequency).and_return(nil)
      end

      it 'returns nil' do
        expect(described_class.calculate_next_period(company)).to be_nil
      end
    end

    context 'with weekly frequency' do
      before do
        allow(config).to receive_messages(frequency: 'weekly', start_date: Date.new(2024, 1, 1))
      end

      context WITH_NO_PREVIOUS_PAYROLL_RUNS do
        before do
          allow(payroll_runs).to receive(:last).and_return(nil)
        end

        it 'calculates period from config start date' do
          result = described_class.calculate_next_period(company)
          expect(result[:start_date]).to eq(Date.new(2024, 1, 1))
          expect(result[:end_date]).to eq(Date.new(2024, 1, 7))
        end
      end

      context WITH_PREVIOUS_PAYROLL_RUN do
        let(:last_run) { instance_double(PayrollRun, period_end_date: Date.new(2024, 1, 7)) }

        before do
          allow(payroll_runs).to receive(:last).and_return(last_run)
        end

        it 'calculates period from last run end date' do
          result = described_class.calculate_next_period(company)
          expect(result[:start_date]).to eq(Date.new(2024, 1, 8))
          expect(result[:end_date]).to eq(Date.new(2024, 1, 14))
        end
      end
    end

    context 'with biweekly frequency' do
      before do
        allow(config).to receive_messages(frequency: 'biweekly', start_date: Date.new(2024, 1, 1))
      end

      context WITH_NO_PREVIOUS_PAYROLL_RUNS do
        before do
          allow(payroll_runs).to receive(:last).and_return(nil)
        end

        it 'calculates 14-day period from config start date' do
          result = described_class.calculate_next_period(company)
          expect(result[:start_date]).to eq(Date.new(2024, 1, 1))
          expect(result[:end_date]).to eq(Date.new(2024, 1, 14))
        end
      end

      context WITH_PREVIOUS_PAYROLL_RUN do
        let(:last_run) { instance_double(PayrollRun, period_end_date: Date.new(2024, 1, 14)) }

        before do
          allow(payroll_runs).to receive(:last).and_return(last_run)
        end

        it 'calculates 14-day period from last run end date' do
          result = described_class.calculate_next_period(company)
          expect(result[:start_date]).to eq(Date.new(2024, 1, 15))
          expect(result[:end_date]).to eq(Date.new(2024, 1, 28))
        end
      end
    end

    context 'with monthly frequency' do
      before do
        allow(config).to receive_messages(frequency: 'monthly', start_date: Date.new(2024, 1, 15))
      end

      context WITH_NO_PREVIOUS_PAYROLL_RUNS do
        before do
          allow(payroll_runs).to receive(:last).and_return(nil)
        end

        it 'calculates period to end of month from config start date' do
          result = described_class.calculate_next_period(company)
          expect(result[:start_date]).to eq(Date.new(2024, 1, 15))
          expect(result[:end_date]).to eq(Date.new(2024, 1, 31))
        end
      end

      context WITH_PREVIOUS_PAYROLL_RUN do
        let(:last_run) { instance_double(PayrollRun, period_end_date: Date.new(2024, 1, 31)) }

        before do
          allow(payroll_runs).to receive(:last).and_return(last_run)
        end

        it 'calculates period to end of month from last run end date' do
          result = described_class.calculate_next_period(company)
          expect(result[:start_date]).to eq(Date.new(2024, 2, 1))
          expect(result[:end_date]).to eq(Date.new(2024, 2, 29))
        end
      end
    end

    context 'with unknown frequency' do
      before do
        allow(config).to receive(:frequency).and_return('unknown')
        allow(payroll_runs).to receive(:last).and_return(nil)
      end

      it 'raises error' do
        expect { described_class.calculate_next_period(company) }.to raise_error('Unknown payroll frequency')
      end
    end
  end
end
