require 'rails_helper'

RSpec.describe PaymentSplit, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payroll_line_item) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:amount) }
    it { is_expected.to validate_numericality_of(:amount).is_greater_than(0) }

    it {
      expect(subject).to validate_numericality_of(:percentage).is_greater_than(0).is_less_than_or_equal_to(100).allow_nil
    }
  end

  describe 'calculate_amount_from_percentage callback' do
    let(:payroll_run) do
      run = build(:payroll_run)
      run.save(validate: false)
      run
    end
    let(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run)
      employee.save(validate: false)
      employee.update_column(:net_pay, 1000.00)
      employee
    end
    let(:payroll_line_item) { payroll_employee.payroll_line_items.first }

    it 'calculates amount from percentage when both percentage and payroll_line_item are present' do
      payment_split = described_class.new(payroll_line_item: payroll_line_item, percentage: 25, amount: 1)
      payment_split.save!

      expect(payment_split.amount).to eq(BigDecimal('250.00'))
    end

    it 'does not calculate amount when percentage is not present' do
      payment_split = described_class.new(payroll_line_item: payroll_line_item, percentage: nil, amount: 100)
      payment_split.save!

      expect(payment_split.amount).to eq(100)
    end
  end
end
