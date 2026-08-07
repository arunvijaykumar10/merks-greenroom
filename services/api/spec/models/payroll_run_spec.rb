require 'rails_helper'

RSpec.describe PayrollRun, type: :model do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end

  describe 'associations' do
    it { is_expected.to belong_to(:company) }
    it { is_expected.to have_many(:payroll_employees).dependent(:destroy) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:period_start) }
    it { is_expected.to validate_presence_of(:period_end) }
    it { is_expected.to validate_presence_of(:run_date) }

    it 'validates period_start uniqueness scoped to company and period_end' do
      existing = build(:payroll_run, company: company, period_start: Date.current, period_end: Date.current + 7.days)
      existing.save(validate: false)
      duplicate = build(:payroll_run, company: company, period_start: Date.current, period_end: Date.current + 7.days)
      expect(duplicate).not_to be_valid
    end

    it 'validates period_end is after period_start' do
      payroll_run = build(:payroll_run, period_start: Date.current, period_end: Date.current - 1.day)
      expect(payroll_run).not_to be_valid
      expect(payroll_run.errors[:period_end]).to include('must be after period start')
    end

    it 'validates run_date is not before period_end' do
      payroll_run = build(:payroll_run, period_end: Date.current, run_date: Date.current - 1.day)
      expect(payroll_run).not_to be_valid
      expect(payroll_run.errors[:run_date]).to include('cannot be before period end')
    end
  end

  describe 'status methods' do
    it 'has status helper methods' do
      payroll_run.status = 'draft'
      expect(payroll_run.draft?).to be true
      expect(payroll_run.pending?).to be false

      payroll_run.status = 'paid'
      expect(payroll_run.paid?).to be true
      expect(payroll_run.draft?).to be false
    end
  end

  describe '#calculate_totals!' do
    let!(:payroll_employee1) do
      employee = build(:payroll_employee, payroll_run: payroll_run)
      employee.save(validate: false)
      employee.update_columns(
        total_gross_wages: 1000,
        total_pre_tax_deductions: 100,
        total_post_tax_deductions: 50,
        total_taxes: 200,
        net_pay: 650
      )
      employee
    end

    let!(:payroll_employee2) do
      employee = build(:payroll_employee, payroll_run: payroll_run)
      employee.save(validate: false)
      employee.update_columns(
        total_gross_wages: 1500,
        total_pre_tax_deductions: 150,
        total_post_tax_deductions: 75,
        total_taxes: 300,
        net_pay: 975
      )
      employee
    end

    it 'calculates and saves totals from line items' do
      payroll_run.calculate_totals!

      expect(payroll_run.total_gross_wages.to_f).to eq(2500.0)
      expect(payroll_run.total_deductions.to_f).to eq(375.0) # 250 + 125
      expect(payroll_run.total_taxes.to_f).to eq(500.0)
      expect(payroll_run.total_net_pay.to_f).to eq(1625.0)
    end
  end
end
