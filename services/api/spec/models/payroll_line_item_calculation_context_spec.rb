require 'rails_helper'

RSpec.describe PayrollLineItem, type: :model do
  describe 'calculation context' do
    let(:payroll_run) do
      run = build(:payroll_run)
      run.save(validate: false)
      run
    end
    let(:payroll_employee) do
      employee = build(:payroll_employee, payroll_run: payroll_run)
      employee.save(validate: false)
      employee
    end
    let(:payroll_line_item) { payroll_employee.payroll_line_items.first }

    describe 'constants' do
      it 'defines calculation contexts' do
        expect(PayrollLineItem::CALCULATION_CONTEXTS).to eq(%w[current_period catch_up])
      end
    end

    describe 'scopes' do
      let!(:current_period_employee) do
        employee = build(:payroll_employee, payroll_run: payroll_run, calculation_context: 'current_period')
        employee.save(validate: false)
        employee
      end
      let!(:catch_up_employee) do
        employee = build(:payroll_employee, payroll_run: payroll_run, calculation_context: 'catch_up')
        employee.save(validate: false)
        employee
      end
      let!(:current_period_item) { current_period_employee.payroll_line_items.first }
      let!(:catch_up_item) { catch_up_employee.payroll_line_items.first }

      it 'filters by current_period' do
        expect(described_class.current_period).to include(current_period_item)
        expect(described_class.current_period).not_to include(catch_up_item)
      end

      it 'filters by catch_up' do
        expect(described_class.catch_up).to include(catch_up_item)
        expect(described_class.catch_up).not_to include(current_period_item)
      end
    end

    describe '#catch_up?' do
      it 'returns true when calculation_context is catch_up' do
        payroll_employee.update!(calculation_context: 'catch_up')
        expect(payroll_line_item.catch_up?).to be true
      end

      it 'returns false when calculation_context is current_period' do
        payroll_employee.update!(calculation_context: 'current_period')
        expect(payroll_line_item.catch_up?).to be false
      end
    end

    describe '#current_period?' do
      it 'returns true when calculation_context is current_period' do
        payroll_employee.update!(calculation_context: 'current_period')
        expect(payroll_line_item.current_period?).to be true
      end

      it 'returns false when calculation_context is catch_up' do
        payroll_employee.update!(calculation_context: 'catch_up')
        expect(payroll_line_item.current_period?).to be false
      end
    end

    describe 'delegation' do
      it 'delegates calculation_context to payrollable' do
        payroll_employee.update!(calculation_context: 'catch_up')
        expect(payroll_line_item.calculation_context).to eq('catch_up')
      end
    end
  end
end
