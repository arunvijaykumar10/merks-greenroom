# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Aea::DevelopmentParser do
  let(:rule_version) { build(:union_rule_version, :aea_development) }
  let(:parser) { described_class.new(rule_version) }

  describe '#weekly_minimum' do
    it 'returns Tier 1 minimum' do
      expect(parser.weekly_minimum(level: 'Tier 1')).to eq(625.0)
    end

    it 'returns Tier 2 minimum' do
      expect(parser.weekly_minimum(level: 'Tier 2')).to eq(1040.0)
    end

    it 'returns Tier 3 minimum' do
      expect(parser.weekly_minimum(level: 'Tier 3')).to eq(1384.0)
    end

    it 'defaults to Tier 1 when no level specified' do
      expect(parser.weekly_minimum).to eq(625.0)
    end
  end

  describe '#dues_rate' do
    it 'returns AEA dues rate' do
      result = parser.dues_rate
      expect(result).to eq({ rate: 2.5, type: :percentage, basis: 'gross_wages' })
    end
  end

  describe '#health_fund_rate' do
    it 'returns $181 flat amount' do
      result = parser.health_fund_rate
      expect(result).to eq({ rate: 181.0, type: :flat_amount })
    end
  end

  describe '#pension_rate' do
    it 'returns 8% pension rate without cap' do
      result = parser.pension_rate
      expect(result).to eq({ rate: 8.0, type: :percentage, basis: 'gross_wages', cap: nil })
    end
  end

  describe '#retirement_401k_rate' do
    it 'returns nil (no 401K for development)' do
      expect(parser.retirement_401k_rate).to be_nil
    end
  end

  describe '#salary_adjustments' do
    it 'returns salary adjustments including overtime' do
      adjustments = parser.salary_adjustments
      expect(adjustments.keys).to include('Overtime Policy', 'Stage Manager Pre Pro')
    end
  end

  describe '#weekly_increments' do
    it 'returns media fee increment' do
      increments = parser.weekly_increments
      expect(increments.keys).to include('Media Fee')
    end
  end

  describe '#non_weekly_compensation' do
    it 'returns empty hash (no non-weekly for development)' do
      expect(parser.non_weekly_compensation).to eq({})
    end
  end

  describe '#deduction_categories' do
    it 'includes AEA-Dues only (no 401k)' do
      expect(parser.deduction_categories).to eq(['AEA-Dues'])
    end
  end

  describe '#fringe_categories' do
    it 'includes health and pension only' do
      expect(parser.fringe_categories).to eq(%w[AEA-Health AEA-Pension])
    end
  end

  describe '#parsed_salary_adjustments' do
    it 'returns empty array (AEA Development adjustments are event-based, not auto-populated)' do
      expect(parser.parsed_salary_adjustments).to eq([])
    end
  end
end
