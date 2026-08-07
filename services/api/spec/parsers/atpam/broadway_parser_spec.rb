# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Atpam::BroadwayParser do
  let(:rule_version) { build(:union_rule_version, :atpam_broadway) }
  let(:parser) { described_class.new(rule_version) }

  describe '#weekly_minimum' do
    it 'returns the weekly minimum' do
      expect(parser.weekly_minimum).to eq(2918.15)
    end

    it 'ignores level parameter (ATPAM has no levels)' do
      expect(parser.weekly_minimum(level: 'musical')).to eq(2918.15)
    end
  end

  describe '#dues_rate' do
    it 'returns ATPAM dues rate with salary_plus_vacation basis' do
      result = parser.dues_rate
      expect(result).to eq({ rate: 3.75, type: :percentage, basis: 'salary_plus_vacation' })
    end
  end

  describe '#health_fund_rate' do
    it 'returns $235 flat amount' do
      result = parser.health_fund_rate
      expect(result).to eq({ rate: 235.0, type: :flat_amount })
    end
  end

  describe '#pension_rate' do
    it 'returns 8% with salary_plus_vacation basis' do
      result = parser.pension_rate
      expect(result).to eq({ rate: 8.0, type: :percentage, basis: 'salary_plus_vacation', cap: nil })
    end
  end

  describe '#annuity_rate' do
    it 'returns 10.5% with salary_plus_vacation basis' do
      result = parser.annuity_rate
      expect(result).to eq({ rate: 10.5, type: :percentage, basis: 'salary_plus_vacation' })
    end
  end

  describe '#vacation_rate' do
    it 'returns 8.50% vacation rate from Rule field' do
      result = parser.vacation_rate
      expect(result).to eq({ rate: 8.5, type: :percentage, basis: 'base_salary' })
    end

    it 'returns 8.50% vacation rate from Amount field as fallback' do
      rv = build(:union_rule_version, :atpam_broadway,
                 rule_data: rule_version.rule_data.deep_merge(
                   'Salary Adjustments' => {
                     'Vacation' => { 'Rule' => nil, 'Amount' => '8.50%' }
                   }
                 ))
      broadway_parser = described_class.new(rv)
      expect(broadway_parser.vacation_rate).to eq({ rate: 8.5, type: :percentage, basis: 'base_salary' })
    end
  end

  describe '#parsed_salary_adjustments' do
    it 'returns vacation adjustment with VAC_PAY category code' do
      adjustments = parser.parsed_salary_adjustments
      expect(adjustments.length).to eq(1)
      expect(adjustments.first).to eq({
                                        category_code: 'VAC_PAY',
                                        rate_type: :percentage,
                                        rate_value: 8.5,
                                        basis: 'base_salary'
                                      })
    end

    it 'returns empty array when no vacation data' do
      rv = build(:union_rule_version, :atpam_broadway,
                 rule_data: rule_version.rule_data.merge('Salary Adjustments' => {}))
      empty_parser = described_class.new(rv)
      expect(empty_parser.parsed_salary_adjustments).to eq([])
    end
  end

  describe '#retirement_401k_rate' do
    it 'returns nil when 401K Rule and Amount are both blank' do
      expect(parser.retirement_401k_rate).to be_nil
    end
  end

  describe '#weekly_increments' do
    it 'returns empty hash (ATPAM has no weekly increments)' do
      expect(parser.weekly_increments).to eq({})
    end
  end

  describe '#non_weekly_compensation' do
    it 'returns empty hash (ATPAM has no non-weekly compensation)' do
      expect(parser.non_weekly_compensation).to eq({})
    end
  end

  describe '#salary_adjustments' do
    it 'returns vacation adjustment' do
      adjustments = parser.salary_adjustments
      expect(adjustments.keys).to include('Vacation')
    end
  end

  describe '#deduction_categories' do
    it 'includes ATPAM-Dues' do
      expect(parser.deduction_categories).to include('ATPAM-Dues')
    end

    it 'does not include ATPAM-401K when Rule and Amount are blank' do
      expect(parser.deduction_categories).not_to include('ATPAM-401K')
    end
  end

  describe '#fringe_categories' do
    it 'includes health, pension, and annuity' do
      expect(parser.fringe_categories).to eq(%w[ATPAM-Health ATPAM-Pension ATPAM-Annuity])
    end
  end

  describe '#benefit_categories' do
    it 'combines deduction and fringe categories' do
      cats = parser.benefit_categories
      expect(cats).to include('ATPAM-Dues', 'ATPAM-Health', 'ATPAM-Pension', 'ATPAM-Annuity')
    end
  end

  describe '#report_columns' do
    it 'returns structured columns with keys, labels, and sources' do
      columns = parser.report_columns
      keys = columns.pluck(:key)

      expect(keys).to eq(%i[dues pension health annuity deferral_rate])
    end

    it 'includes dues column with percentage label' do
      dues_col = parser.report_columns.find { |c| c[:key] == :dues }
      expect(dues_col[:label]).to eq('Dues 3.75%')
      expect(dues_col[:source]).to eq(:deduction)
      expect(dues_col[:category]).to eq('ATPAM-Dues')
    end

    it 'includes health column with flat amount label' do
      health_col = parser.report_columns.find { |c| c[:key] == :health }
      expect(health_col[:label]).to eq('Health $235')
      expect(health_col[:source]).to eq(:employer_fringe)
      expect(health_col[:category]).to eq('ATPAM-Health')
    end

    it 'includes pension column with percentage label' do
      pension_col = parser.report_columns.find { |c| c[:key] == :pension }
      expect(pension_col[:label]).to eq('Pension 8.0%')
      expect(pension_col[:source]).to eq(:employer_fringe)
    end

    it 'includes annuity column with percentage label' do
      annuity_col = parser.report_columns.find { |c| c[:key] == :annuity }
      expect(annuity_col[:label]).to eq('Annuity 10.5%')
      expect(annuity_col[:source]).to eq(:employer_fringe)
      expect(annuity_col[:category]).to eq('ATPAM-Annuity')
    end

    it 'does not include vacation_pay in columns (it is a top-level field)' do
      vac_col = parser.report_columns.find { |c| c[:key] == :vacation_pay }
      expect(vac_col).to be_nil
    end

    it 'does not include 401k columns when 401K rule is blank' do
      k401_col = parser.report_columns.find { |c| c[:key] == :employee_401k }
      expect(k401_col).to be_nil
    end

    it 'always includes deferral_rate as a meta column' do
      dr_col = parser.report_columns.find { |c| c[:key] == :deferral_rate }
      expect(dr_col).not_to be_nil
      expect(dr_col[:source]).to eq(:meta)
      expect(dr_col[:label]).to eq('Deferral Rate')
    end
  end
end
