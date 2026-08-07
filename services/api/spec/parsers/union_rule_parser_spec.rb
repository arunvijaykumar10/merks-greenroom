# frozen_string_literal: true

require 'rails_helper'

RSpec.describe UnionRuleParser do
  describe '.for' do
    it 'returns AEA Production parser' do
      parser_class = described_class.for(union_code: 'AEA', agreement_type: 'Production')
      expect(parser_class).to eq(Aea::ProductionParser)
    end

    it 'returns AEA Production parser for Production Contract' do
      parser_class = described_class.for(union_code: 'AEA', agreement_type: 'Production Contract')
      expect(parser_class).to eq(Aea::ProductionParser)
    end

    it 'returns AEA Development parser' do
      parser_class = described_class.for(union_code: 'AEA', agreement_type: 'Development')
      expect(parser_class).to eq(Aea::DevelopmentParser)
    end

    it 'returns ATPAM Broadway parser' do
      parser_class = described_class.for(union_code: 'ATPAM', agreement_type: 'Broadway')
      expect(parser_class).to eq(Atpam::BroadwayParser)
    end

    it 'returns ATPAM Development parser' do
      parser_class = described_class.for(union_code: 'ATPAM', agreement_type: 'Development')
      expect(parser_class).to eq(Atpam::DevelopmentParser)
    end

    it 'raises UnknownUnionError for unknown union code' do
      expect do
        described_class.for(union_code: 'UNKNOWN', agreement_type: 'Production')
      end.to raise_error(UnionRuleParser::UnknownUnionError, /No parser registered for union: UNKNOWN/)
    end

    it 'raises UnknownUnionError for unknown agreement type' do
      expect do
        described_class.for(union_code: 'AEA', agreement_type: 'Unknown Agreement')
      end.to raise_error(UnionRuleParser::UnknownUnionError, /No parser for AEA agreement: Unknown Agreement/)
    end
  end

  describe 'base class interface' do
    let(:rule_version) { build(:union_rule_version) }
    let(:parser) { described_class.new(rule_version) }

    it 'raises NotImplementedError for weekly_minimum' do
      expect { parser.weekly_minimum }.to raise_error(NotImplementedError)
    end

    it 'raises NotImplementedError for dues_rate' do
      expect { parser.dues_rate }.to raise_error(NotImplementedError)
    end

    it 'raises NotImplementedError for health_fund_rate' do
      expect { parser.health_fund_rate }.to raise_error(NotImplementedError)
    end

    it 'raises NotImplementedError for pension_rate' do
      expect { parser.pension_rate }.to raise_error(NotImplementedError)
    end

    it 'returns nil for retirement_401k_rate by default' do
      expect(parser.retirement_401k_rate).to be_nil
    end

    it 'returns nil for annuity_rate by default' do
      expect(parser.annuity_rate).to be_nil
    end

    it 'returns nil for vacation_rate by default' do
      expect(parser.vacation_rate).to be_nil
    end

    it 'returns empty hash for weekly_increments with empty rule_data' do
      expect(parser.weekly_increments).to eq({})
    end

    it 'returns empty hash for non_weekly_compensation with empty rule_data' do
      expect(parser.non_weekly_compensation).to eq({})
    end

    it 'returns empty hash for salary_adjustments with empty rule_data' do
      expect(parser.salary_adjustments).to eq({})
    end

    it 'returns empty hash for leave_policies with empty rule_data' do
      expect(parser.leave_policies).to eq({})
    end

    it 'returns empty array for parsed_salary_adjustments by default' do
      expect(parser.parsed_salary_adjustments).to eq([])
    end
  end

  describe '#calculate_non_weekly_amount' do
    let(:rule_version) { build(:union_rule_version, :aea_production) }
    let(:parser) { described_class.for(union_code: 'AEA', agreement_type: 'Production').new(rule_version) }

    it 'calculates 1/8th of own salary' do
      result = parser.calculate_non_weekly_amount(2717, '1/8th of own salary per performance', 'salary')
      expect(result).to eq((2717.0 / 8).round(2))
    end

    it 'calculates 1/6th of own salary' do
      result = parser.calculate_non_weekly_amount(2717, '1/6th of own salary', 'salary')
      expect(result).to eq((2717.0 / 6).round(2))
    end

    it 'returns nil for per performance rule with salary_rehearsal earning code' do
      result = parser.calculate_non_weekly_amount(2717, '1/8th of own salary per performance', 'salary_rehearsal')
      expect(result).to be_nil
    end

    it 'returns nil for unrecognized rules' do
      result = parser.calculate_non_weekly_amount(2717, 'some unknown rule', 'salary')
      expect(result).to be_nil
    end
  end
end
