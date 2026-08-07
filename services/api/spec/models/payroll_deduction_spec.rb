require 'rails_helper'

RSpec.describe PayrollDeduction, type: :model do
  describe 'validations' do
    it { is_expected.to validate_presence_of(:deduction_category) }
    it { is_expected.to validate_presence_of(:deduction_type) }
    it { is_expected.to validate_presence_of(:rate) }
    it { is_expected.to validate_presence_of(:source) }
    it { is_expected.to validate_inclusion_of(:deduction_category).in_array(PayrollDeduction::DEDUCTION_CATEGORIES) }
    it { is_expected.to validate_inclusion_of(:source).in_array(PayrollDeduction::SOURCES) }
    it { is_expected.to validate_numericality_of(:rate) }
  end

  describe 'scopes' do
    it 'has pre_tax scope' do
      expect(described_class).to respond_to(:pre_tax)
    end

    it 'has post_tax scope' do
      expect(described_class).to respond_to(:post_tax)
    end

    it 'has default_deductions scope' do
      expect(described_class).to respond_to(:default_deductions)
    end

    it 'has custom_deductions scope' do
      expect(described_class).to respond_to(:custom_deductions)
    end
  end

  describe 'instance methods' do
    describe '#default?' do
      it 'returns true for default source' do
        deduction = described_class.new(source: 'default')
        expect(deduction.default?).to be true
      end

      it 'returns false for custom source' do
        deduction = described_class.new(source: 'custom')
        expect(deduction.default?).to be false
      end
    end

    describe '#custom?' do
      it 'returns true for custom source' do
        deduction = described_class.new(source: 'custom')
        expect(deduction.custom?).to be true
      end

      it 'returns false for default source' do
        deduction = described_class.new(source: 'default')
        expect(deduction.custom?).to be false
      end
    end
  end

  describe 'deletion validation' do
    it 'validates deletion prevention for default deductions' do
      deduction = described_class.new(source: 'default')
      expect(deduction.default?).to be true
      expect { deduction.send(:validate_can_delete) }.to throw_symbol(:abort)
    end
  end

  describe 'amount validation' do
    it 'validates amount does not exceed total gross wages' do
      payroll_employee = double('payroll_employee', gross_base: 1000, total_increments: 200,
                                                    total_salary_adjustments: 100, marked_for_destruction?: false)
      payroll_line_item = double('payroll_line_item', marked_for_destruction?: false)
      payroll_deductions = double('payroll_deductions')
      where_not_result = double('where_not_result')

      allow(payroll_deductions).to receive(:where).and_return(where_not_result)
      allow(where_not_result).to receive_messages(not: where_not_result, sum: 0)

      deduction = described_class.new(
        deduction_category: 'pre_tax',
        deduction_type: '401k',
        rate: 1500,
        units: 1,
        amount: 1500,
        source: 'custom'
      )

      allow(deduction).to receive_messages(payroll_employee: payroll_employee, payroll_line_item: payroll_line_item)
      allow(payroll_employee).to receive(:payroll_deductions).and_return(payroll_deductions)

      expect(deduction).not_to be_valid
      expect(deduction.errors[:amount]).to include('Total deductions cannot be greater than total gross wages ($1300.00)')
    end

    it 'allows amount equal to total gross wages' do
      payroll_employee = double('payroll_employee', gross_base: 1000, total_increments: 200,
                                                    total_salary_adjustments: 100, marked_for_destruction?: false)
      payroll_line_item = double('payroll_line_item', marked_for_destruction?: false)
      payroll_deductions = double('payroll_deductions')
      where_not_result = double('where_not_result')

      allow(payroll_deductions).to receive(:where).and_return(where_not_result)
      allow(where_not_result).to receive_messages(not: where_not_result, sum: 0)

      deduction = described_class.new(
        deduction_category: 'pre_tax',
        deduction_type: '401k',
        rate: 1300,
        units: 1,
        amount: 1300,
        source: 'custom'
      )

      allow(deduction).to receive_messages(payroll_employee: payroll_employee, payroll_line_item: payroll_line_item)
      allow(payroll_employee).to receive(:payroll_deductions).and_return(payroll_deductions)

      expect(deduction).to be_valid
    end
  end
end
