require 'rails_helper'

RSpec.describe PayrollSalaryAdjustment, type: :model do
  let(:payroll_salary_adjustment) do
    adjustment = build(:payroll_salary_adjustment)
    adjustment.save(validate: false)
    adjustment
  end
  let(:category) do
    SalaryAdjustmentCategory.find_or_create_by!(code: 'PERF') do |c|
      c.name = 'Performance'
      c.category_type = 'performance'
      c.active = true
    end
  end

  describe 'associations' do
    it { is_expected.to belong_to(:payroll_line_item) }
    it { is_expected.to belong_to(:salary_adjustment_category) }
    it { is_expected.to have_many(:payroll_increments).dependent(:nullify) }
  end

  describe 'validations' do
    subject { build(:payroll_salary_adjustment) }

    it { is_expected.to validate_presence_of(:rate) }
    it { is_expected.to validate_presence_of(:units) }
    it { is_expected.to validate_numericality_of(:rate) }
    it { is_expected.to validate_numericality_of(:units) }
  end

  describe 'callbacks' do
    describe 'calculate_amount' do
      it 'calculates amount on save' do
        payroll_run = build(:payroll_run)
        payroll_run.save(validate: false)
        payroll_employee = build(:payroll_employee_with_engagement, payroll_run: payroll_run)
        payroll_employee.save(validate: false)
        payroll_line_item = build(:payroll_line_item, payrollable: payroll_employee)
        payroll_line_item.save(validate: false)

        adjustment = build(:payroll_salary_adjustment, payroll_line_item: payroll_line_item, rate: 750, units: 2)
        adjustment.save!
        expect(adjustment.amount).to eq(1500.0)
      end
    end

    describe 'recalculate_payroll_employee' do
      let(:payroll_run) do
        run = build(:payroll_run)
        run.save(validate: false)
        run
      end
      let(:payroll_employee) do
        employee = build(:payroll_employee_with_engagement, payroll_run: payroll_run)
        employee.save(validate: false)
        employee
      end
      let(:payroll_line_item) do
        item = build(:payroll_line_item, payrollable: payroll_employee)
        item.save(validate: false)
        item
      end

      it 'recalculates payroll employee on create' do
        expect(payroll_employee).to receive(:recalculate!)
        adjustment = build(:payroll_salary_adjustment, payroll_line_item: payroll_line_item)
        adjustment.save(validate: false)
      end

      it 'recalculates payroll employee on update' do
        adjustment = build(:payroll_salary_adjustment, payroll_line_item: payroll_line_item)
        adjustment.save(validate: false)
        expect(payroll_employee).to receive(:recalculate!)
        adjustment.update!(rate: 1000)
      end

      it 'recalculates payroll employee on destroy' do
        adjustment = build(:payroll_salary_adjustment, payroll_line_item: payroll_line_item)
        adjustment.save(validate: false)
        expect(payroll_employee).to receive(:recalculate!)
        adjustment.destroy!
      end
    end
  end

  describe 'integration with PayrollEmployee' do
    let(:payroll_run) do
      run = build(:payroll_run)
      run.save(validate: false)
      run
    end
    let(:payroll_employee) do
      employee = build(:payroll_employee_with_engagement, payroll_run: payroll_run, base_rate: 1000)
      employee.save(validate: false)
      employee
    end
    let(:payroll_line_item) do
      item = build(:payroll_line_item, payrollable: payroll_employee)
      item.save(validate: false)
      item
    end

    it 'updates gross wages when salary adjustment is added' do
      initial_gross = payroll_employee.total_gross_wages
      adjustment = build(:payroll_salary_adjustment, payroll_line_item: payroll_line_item, rate: 500, units: 2)
      adjustment.save(validate: false)

      payroll_employee.reload
      expect(payroll_employee.total_salary_adjustments).to eq(1000.0)
      expect(payroll_employee.total_gross_wages).to eq(initial_gross + 1000.0)
    end

    it 'updates gross wages when increment is added' do
      payroll_employee.total_gross_wages
      increment_employee = build(:payroll_employee, payroll_run: payroll_run)
      increment_employee.save(validate: false)
      increment_line_item = build(:payroll_line_item, payrollable: increment_employee)
      increment_line_item.save(validate: false)
      increment = build(:payroll_increment, payroll_employee: increment_employee,
                                            payroll_line_item: increment_line_item, rate: 200, units: 3)
      increment.save(validate: false)

      increment_employee.reload
      expect(increment_employee.total_increments).to eq(50.0)
      expect(increment_employee.total_gross_wages).to eq(increment_employee.base_rate + 50.0)
    end
  end

  describe 'instance methods' do
    let(:positive_adjustment) { described_class.new(rate: 100) }
    let(:negative_adjustment) { described_class.new(rate: -50) }

    describe '#positive_rate?' do
      it 'returns true for positive rates' do
        expect(positive_adjustment.positive_rate?).to be true
      end

      it 'returns false for negative rates' do
        expect(negative_adjustment.positive_rate?).to be false
      end
    end

    describe '#negative_rate?' do
      it 'returns false for positive rates' do
        expect(positive_adjustment.negative_rate?).to be false
      end

      it 'returns true for negative rates' do
        expect(negative_adjustment.negative_rate?).to be true
      end
    end
  end
end
