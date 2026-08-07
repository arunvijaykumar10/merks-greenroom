# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Aea::ProductionParser do
  let(:rule_version) { build(:union_rule_version, :aea_production) }
  let(:parser) { described_class.new(rule_version) }

  describe '#weekly_minimum' do
    it 'returns Musical minimum when level is musical' do
      expect(parser.weekly_minimum(level: 'musical')).to eq(2717.0)
    end

    it 'returns Dramatic minimum when level is dramatic' do
      expect(parser.weekly_minimum(level: 'dramatic')).to eq(2717.0)
    end

    it 'defaults to Musical minimum when no level specified' do
      expect(parser.weekly_minimum).to eq(2717.0)
    end
  end

  describe '#dues_rate' do
    it 'returns AEA dues rate as percentage' do
      result = parser.dues_rate
      expect(result).to eq({ rate: 2.5, type: :percentage, basis: 'gross_wages' })
    end
  end

  describe '#health_fund_rate' do
    it 'returns nil when Employer Fringes has no Health entry' do
      expect(parser.health_fund_rate).to be_nil
    end
  end

  describe '#pension_rate' do
    it 'returns nil when Employer Fringes has no Pension entry' do
      expect(parser.pension_rate).to be_nil
    end
  end

  describe '#retirement_401k_rate' do
    it 'returns full 401k rate without part' do
      result = parser.retirement_401k_rate
      expect(result).to eq({ rate: 3.0, type: :percentage, basis: 'base_rate' })
    end

    it 'returns nil for employer portion (not in rule)' do
      expect(parser.retirement_401k_rate(part: 'employer')).to be_nil
    end

    it 'returns employee portion' do
      result = parser.retirement_401k_rate(part: 'employee')
      expect(result).to eq({ rate: 3.0, type: :percentage, basis: 'base_rate' })
    end
  end

  describe '#annuity_rate' do
    it 'returns nil for AEA Production' do
      expect(parser.annuity_rate).to be_nil
    end
  end

  describe '#vacation_rate' do
    it 'returns nil for AEA Production' do
      expect(parser.vacation_rate).to be_nil
    end
  end

  describe '#weekly_increments' do
    it 'returns all weekly increment types' do
      increments = parser.weekly_increments
      expect(increments.keys).to include('Principal Increment', 'Swing Increment', 'Dance Captain Increment', 'Media Fee')
    end
  end

  describe '#non_weekly_compensation' do
    it 'returns non-weekly compensation types' do
      nwc = parser.non_weekly_compensation
      expect(nwc.keys).to include('Understudy Performance Bump', 'Tech Bump')
    end
  end

  describe '#deduction_categories' do
    it 'includes AEA-Dues and AEA-401K' do
      expect(parser.deduction_categories).to include('AEA-Dues', 'AEA-401K')
    end
  end

  describe '#fringe_categories' do
    it 'returns empty array when Employer Fringes is empty' do
      expect(parser.fringe_categories).to eq([])
    end
  end

  describe '#calculate_increment_amount' do
    it 'returns fixed amount for increments without rules' do
      result = parser.calculate_increment_amount('Principal Increment')
      expect(result).to eq(62.0)
    end

    it 'calculates percentage of actor minimum for rule-based increments' do
      result = parser.calculate_increment_amount('Swing Increment', actor_minimum: 2717.0)
      expect(result).to eq((2717.0 * 0.06).round(2))
    end

    it 'calculates dance captain increment at 20% of actor minimum' do
      result = parser.calculate_increment_amount('Dance Captain Increment', actor_minimum: 2717.0)
      expect(result).to eq((2717.0 * 0.20).round(2))
    end

    it 'returns nil for rule-based increment without actor_minimum' do
      result = parser.calculate_increment_amount('Swing Increment')
      expect(result).to be_nil
    end
  end

  describe '#leave_policies' do
    it 'returns leave policies' do
      policies = parser.leave_policies
      expect(policies).to include('Sick Leave', 'Personal Days')
    end
  end

  describe '#parsed_salary_adjustments' do
    it 'returns empty array (AEA Production has no auto-populated salary adjustments)' do
      expect(parser.parsed_salary_adjustments).to eq([])
    end
  end

  describe '#report_columns' do
    it 'returns structured columns with keys, labels, and sources' do
      columns = parser.report_columns
      keys = columns.pluck(:key)

      expect(keys).to include(:dues, :employee_401k, :deferral_rate)
    end

    it 'includes dues column with percentage label' do
      dues_col = parser.report_columns.find { |c| c[:key] == :dues }
      expect(dues_col[:label]).to eq('Dues 2.5%')
      expect(dues_col[:source]).to eq(:deduction)
      expect(dues_col[:category]).to eq('AEA-Dues')
    end

    it 'does not include health column when Employer Fringes has no Health entry' do
      health_col = parser.report_columns.find { |c| c[:key] == :health }
      expect(health_col).to be_nil
    end

    it 'does not include pension column when Employer Fringes has no Pension entry' do
      pension_col = parser.report_columns.find { |c| c[:key] == :pension }
      expect(pension_col).to be_nil
    end

    it 'includes employee 401k column when 401K rule is present' do
      k401_col = parser.report_columns.find { |c| c[:key] == :employee_401k }
      expect(k401_col).not_to be_nil
      expect(k401_col[:label]).to eq('Employee 401K 3.0%')
      expect(k401_col[:source]).to eq(:deduction)
      expect(k401_col[:category]).to eq('AEA-401K')
    end

    it 'does not include employer 401k column when Employer Fringes has no 401K entry' do
      employer_col = parser.report_columns.find { |c| c[:key] == :employer_401k }
      expect(employer_col).to be_nil
    end

    it 'includes deferral_rate as a meta column' do
      dr_col = parser.report_columns.find { |c| c[:key] == :deferral_rate }
      expect(dr_col[:source]).to eq(:meta)
      expect(dr_col[:label]).to eq('Deferral Rate')
    end
  end
end
