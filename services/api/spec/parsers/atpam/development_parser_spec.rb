# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Atpam::DevelopmentParser do
  let(:rule_version) { build(:union_rule_version, :atpam_development) }
  let(:parser) { described_class.new(rule_version) }

  describe '#weekly_minimum' do
    it 'returns the weekly minimum' do
      expect(parser.weekly_minimum).to eq(1200.0)
    end
  end

  describe '#dues_rate' do
    it 'returns ATPAM dues rate' do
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
    it 'returns 10.5% annuity rate' do
      result = parser.annuity_rate
      expect(result).to eq({ rate: 10.5, type: :percentage, basis: 'salary_plus_vacation' })
    end
  end

  describe '#vacation_rate' do
    it 'returns 8.50% vacation rate' do
      result = parser.vacation_rate
      expect(result).to eq({ rate: 8.5, type: :percentage, basis: 'base_salary' })
    end
  end

  describe '#retirement_401k_rate' do
    it 'returns nil (no 401K for development)' do
      expect(parser.retirement_401k_rate).to be_nil
    end
  end

  describe '#deduction_categories' do
    it 'includes only ATPAM-Dues' do
      expect(parser.deduction_categories).to eq(['ATPAM-Dues'])
    end
  end

  describe '#fringe_categories' do
    it 'includes health, pension, and annuity' do
      expect(parser.fringe_categories).to eq(%w[ATPAM-Health ATPAM-Pension ATPAM-Annuity])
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
  end
end
