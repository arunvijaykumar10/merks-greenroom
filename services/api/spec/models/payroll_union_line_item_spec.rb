require 'rails_helper'

RSpec.describe PayrollUnionLineItem, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payroll_run) }
    it { is_expected.to belong_to(:payroll_line_item) }
    it { is_expected.to belong_to(:payee) }
    it { is_expected.to belong_to(:union) }
  end

  describe '#gross_salary' do
    it 'returns the amount from union_data' do
      item = build(:payroll_union_line_item, union_data: { 'amount' => 1000.0 })
      expect(item.gross_salary).to eq(1000.0)
    end
  end

  describe '#breakdown' do
    it 'returns breakdown hash' do
      union_data = {
        'dues_2_5_percent' => 25.0,
        'health' => 150.0,
        'pensions_6_percent' => 60.0,
        'k401_1_percent' => 10.0,
        'k401_3_percent' => 30.0,
        'deferral_rate' => 3.0
      }
      item = build(:payroll_union_line_item, union_data: union_data)

      expect(item.breakdown).to eq({
                                     dues_2_5_percent: 25.0,
                                     health: 150.0,
                                     pensions_6_percent: 60.0,
                                     k401_1_percent: 10.0,
                                     k401_3_percent: 30.0,
                                     deferral_rate: 3.0
                                   })
    end
  end
end
