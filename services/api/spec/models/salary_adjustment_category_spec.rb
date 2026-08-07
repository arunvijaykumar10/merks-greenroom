require 'rails_helper'

RSpec.describe SalaryAdjustmentCategory, type: :model do
  describe '.performance_categories' do
    it 'returns categories with performance types' do
      result = described_class.performance_categories
      expect(result.to_sql).to include('performance', 'overage', 'royalty', 'profit')
    end
  end

  describe '.penalty_categories' do
    it 'returns categories with penalty types' do
      result = described_class.penalty_categories
      expect(result.to_sql).to include('penalty', 'lateness')
    end
  end

  describe '.benefit_categories' do
    it 'returns categories with benefit types' do
      result = described_class.benefit_categories
      expect(result.to_sql).to include('vacation', 'sick', 'bereavement')
    end
  end
end
