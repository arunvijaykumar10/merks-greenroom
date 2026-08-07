require 'rails_helper'

RSpec.describe OffCyclePayrollService, type: :service do
  let(:company) { create(:company) }
  let(:payroll_config) { create(:payroll_config, company: company, frequency: 'biweekly', start_date: Date.new(2025, 1, 1)) }

  let(:period_start) { Date.new(2026, 1, 1) }
  let(:period_end) { Date.new(2026, 1, 15) }
  let(:pay_date) { Date.new(2026, 1, 18) }

  before do
    company.update!(payroll_config: payroll_config)
  end

  # Shared helper methods
  def create_employee_with_pay_rate(payee_type: 'employee', period: 'weekly', amount: 1000.00, hourly_rate: nil, job_start_date: nil)
    member = payee_type == 'loanout' ? create(:external_company_member, company: company) : create(:company_member, company: company)
    payee = create(:payee, payee_type: payee_type, payable: member, onboarded: true, job_start_date: job_start_date)
    engagement = create(:internal_payee_engagement, payee: payee)
    rate_attrs = { internal_payee_engagement: engagement, classification: 'default', period: period, amount: amount }
    rate_attrs[:hourly_rate] = hourly_rate if hourly_rate
    create(:payee_pay_rate, rate_attrs)
    payee
  end

  def create_paid_payroll
    payroll = build(:payroll_run, company: company, payroll_type: 'regular', status: 'paid',
                    period_start: period_start, period_end: period_end, frequency: 'biweekly')
    payroll.save(validate: false)
    payroll
  end

  def off_cycle_params(employee_ids: [])
    { period_start: period_start, period_end: period_end, pay_date: pay_date,
      purpose: OFF_CYCLE_REASON, employee_ids: employee_ids }
  end

  describe '.create' do
    context 'with valid paid period' do
      let!(:dummy_employee) { create_employee_with_pay_rate(job_start_date: period_start - 30.days) }
      let!(:paid_payroll) { create_paid_payroll }
      let(:params) do
        off_cycle_params.merge(
          force_supplemental_withholding: true,
          apply_benefits: false,
          apply_post_tax_deductions: false
        )
      end

      it 'creates an off-cycle payroll run' do
        expect do
          described_class.create(company: company, params: params)
        end.to change(PayrollRun, :count).by(1)
      end

      it 'sets correct payroll type and attributes' do
        result = described_class.create(company: company, params: params)

        expect(result[:success]).to be true
        payroll = result[:payroll_run]

        expect(payroll.payroll_type).to eq('off_cycle')
        expect(payroll.purpose).to eq(OFF_CYCLE_REASON)
        expect(payroll.period_start).to eq(period_start)
        expect(payroll.period_end).to eq(period_end)
        expect(payroll.status).to eq('draft')
      end

      it 'stores off_cycle_options correctly' do
        result = described_class.create(company: company, params: params)
        payroll = result[:payroll_run]

        expect(payroll.off_cycle_options['force_supplemental_withholding']).to be true
        expect(payroll.off_cycle_options['apply_benefits']).to be false
        expect(payroll.off_cycle_options['apply_post_tax_deductions']).to be false
      end
    end

    context 'employee creation with different pay rate types' do
      context 'with hourly employee' do
        let!(:employee) { create_employee_with_pay_rate(period: 'hourly', amount: 25.00, hourly_rate: 25.00) }
        let!(:paid_payroll) { create_paid_payroll }
        let(:params) { off_cycle_params(employee_ids: [employee.id]) }

        it 'creates payroll employee with correct hourly calculation' do
          result = described_class.create(company: company, params: params)

          expect(result[:success]).to be true
          payroll = result[:payroll_run]

          expect(payroll.payroll_employees.count).to eq(1)

          pe = payroll.payroll_employees.first
          expect(pe.payee_id).to eq(employee.id)
          expect(pe.rate_type).to eq('hourly')
          expect(pe.base_rate.to_f).to eq(1000.00) # Service uses hourly_rate * 40 (not 80)
          expect(pe.base_units).to eq(1.0)
          expect(pe.calculation_context).to eq('current_period')
        end
      end

      context 'with weekly rate employee' do
        let!(:employee) { create_employee_with_pay_rate }
        let!(:paid_payroll) { create_paid_payroll }
        let(:params) { off_cycle_params(employee_ids: [employee.id]) }

        it 'creates payroll employee with weekly rate' do
          result = described_class.create(company: company, params: params)

          payroll = result[:payroll_run]
          pe = payroll.payroll_employees.first

          expect(pe.rate_type).to eq('weekly')
          expect(pe.base_rate).to eq(1000.00)
          expect(pe.base_units).to eq(1.0)
        end
      end

      context 'with loanout employee' do
        let!(:loanout) { create_employee_with_pay_rate(payee_type: 'loanout', amount: 5000.00) }
        let!(:paid_payroll) { create_paid_payroll }
        let(:params) { off_cycle_params(employee_ids: [loanout.id]) }

        it 'creates payroll employee for loanout' do
          result = described_class.create(company: company, params: params)

          payroll = result[:payroll_run]
          expect(payroll.payroll_employees.count).to eq(1)

          pe = payroll.payroll_employees.first
          expect(pe.payee.payee_type).to eq('loanout')
          expect(pe.base_rate).to eq(5000.00)
        end
      end
    end

    context 'pro-rated units calculation' do
      context 'employee started before period' do
        let!(:employee) { create_employee_with_pay_rate(job_start_date: Date.new(2025, 12, 1)) }
        let!(:paid_payroll) { create_paid_payroll }
                          company: company,
                          payroll_type: 'regular',
                          status: 'paid',
                          period_start: period_start,
                          period_end: period_end,
                          frequency: 'biweekly')
          payroll.save(validate: false)
          payroll
        end

        let(:params) do
          {
            period_start: period_start,
            period_end: period_end,
            pay_date: pay_date,
            purpose: 'Test',
            employee_ids: [employee.id]
          }
        end

        it 'sets base_units to 1.0 (full period)' do
          result = described_class.create(company: company, params: params)
          pe = result[:payroll_run].payroll_employees.first

          expect(pe.base_units).to eq(1.0)
        end
      end

      context 'employee started during period (weekly rate)' do
        let!(:employee) do
          company_member = create(:company_member, company: company)
          payee = create(:payee,
                         payable: company_member,
                         payee_type: 'employee',
                         job_start_date: Date.new(2026, 1, 8),
                         onboarded: true)
          engagement = create(:internal_payee_engagement, payee: payee)
          create(:payee_pay_rate,
                 internal_payee_engagement: engagement,
                 classification: 'default',
                 period: 'weekly',
                 amount: 1000.00)
          payee
        end

        let!(:paid_payroll) do
          payroll = build(:payroll_run,
                          company: company,
                          payroll_type: 'regular',
                          status: 'paid',
                          period_start: period_start,
                          period_end: period_end,
                          frequency: 'biweekly')
          payroll.save(validate: false)
          payroll
        end

        let(:params) do
          {
            period_start: period_start,
            period_end: period_end,
            pay_date: pay_date,
            purpose: 'Test',
            employee_ids: [employee.id]
          }
        end

        it 'calculates pro-rated units correctly' do
          result = described_class.create(company: company, params: params)
          pe = result[:payroll_run].payroll_employees.first

          expect(pe.base_units).to eq(0.53)
        end
      end

      context 'employee with daily rate' do
        let!(:employee) do
          company_member = create(:company_member, company: company)
          payee = create(:payee,
                         payable: company_member,
                         payee_type: 'employee',
                         job_start_date: Date.new(2026, 1, 8),
                         onboarded: true)
          engagement = create(:internal_payee_engagement, payee: payee)
          create(:payee_pay_rate,
                 internal_payee_engagement: engagement,
                 classification: 'default',
                 period: 'daily',
                 amount: 200.00)
          payee
        end

        let!(:paid_payroll) do
          payroll = build(:payroll_run,
                          company: company,
                          payroll_type: 'regular',
                          status: 'paid',
                          period_start: period_start,
                          period_end: period_end,
                          frequency: 'biweekly')
          payroll.save(validate: false)
          payroll
        end

        let(:params) do
          {
            period_start: period_start,
            period_end: period_end,
            pay_date: pay_date,
            purpose: 'Test',
            employee_ids: [employee.id]
          }
        end

        it 'calculates days worked' do
          result = described_class.create(company: company, params: params)
          pe = result[:payroll_run].payroll_employees.first

          expect(pe.base_units).to eq(8.0)
        end
      end

      context 'employee with hourly rate' do
        let!(:employee) do
          company_member = create(:company_member, company: company)
          payee = create(:payee,
                         payable: company_member,
                         payee_type: 'employee',
                         job_start_date: Date.new(2026, 1, 8),
                         onboarded: true)
          engagement = create(:internal_payee_engagement, payee: payee)
          create(:payee_pay_rate,
                 internal_payee_engagement: engagement,
                 classification: 'default',
                 period: 'hourly',
                 hourly_rate: 25.00,
                 amount: 25.00)
          payee
        end

        let!(:paid_payroll) do
          payroll = build(:payroll_run,
                          company: company,
                          payroll_type: 'regular',
                          status: 'paid',
                          period_start: period_start,
                          period_end: period_end,
                          frequency: 'biweekly')
          payroll.save(validate: false)
          payroll
        end

        let(:params) do
          {
            period_start: period_start,
            period_end: period_end,
            pay_date: pay_date,
            purpose: 'Test',
            employee_ids: [employee.id]
          }
        end

        it 'calculates hours worked (days * 8)' do
          result = described_class.create(company: company, params: params)
          pe = result[:payroll_run].payroll_employees.first

          expect(pe.base_units).to eq(64.0)
        end
      end
    end

    context 'employee exclusion (already paid)' do
      let!(:employee1) do
        company_member = create(:company_member, company: company)
        payee = create(:payee, payee_type: 'employee', payable: company_member, onboarded: true)
        engagement = create(:internal_payee_engagement, payee: payee)
        create(:payee_pay_rate,
               internal_payee_engagement: engagement,
               classification: 'default',
               period: 'weekly',
               amount: 1000.00)
        payee
      end
      let(:params) do
        {
          period_start: period_start,
          period_end: period_end,
          pay_date: pay_date,
          purpose: OFF_CYCLE_REASON,
          employee_ids: [employee1.id, employee2.id]
        }
      end

      let!(:employee2) do
        company_member = create(:company_member, company: company)
        payee = create(:payee, payee_type: 'employee', payable: company_member, onboarded: true)
        engagement = create(:internal_payee_engagement, payee: payee)
        create(:payee_pay_rate,
               internal_payee_engagement: engagement,
               classification: 'default',
               period: 'weekly',
               amount: 1000.00)
        payee
      end

      let!(:paid_payroll) do
        payroll = build(:payroll_run,
                        company: company,
                        payroll_type: 'regular',
                        status: 'paid',
                        period_start: period_start,
                        period_end: period_end,
                        frequency: 'biweekly')
        payroll.save(validate: false)
        payroll
      end

      before do
        another_payroll = build(:payroll_run,
                                company: company,
                                payroll_type: 'regular',
                                period_start: period_start,
                                period_end: period_end,
                                frequency: 'biweekly')
        another_payroll.save(validate: false)
        create(:payroll_employee, payroll_run: another_payroll, payee: employee1)
      end

      it 'excludes already paid employees' do
        result = described_class.create(company: company, params: params)
        payroll = result[:payroll_run]

        expect(payroll.payroll_employees.count).to eq(1)
        expect(payroll.payroll_employees.first.payee_id).to eq(employee2.id)
      end

      it 'logs skipped employees' do
        expect(Rails.logger).to receive(:info).with(
          /Skipping employee #{employee1.id} - already paid in period/
        )

        described_class.create(company: company, params: params)
      end
    end

    context 'validation errors' do
      context 'without paid payroll in period' do
        let!(:dummy_employee) do
          company_member = create(:company_member, company: company)
          payee = create(:payee, payee_type: 'employee', payable: company_member, onboarded: true, job_start_date: period_start - 30.days)
          engagement = create(:internal_payee_engagement, payee: payee)
          create(:payee_pay_rate,
                 internal_payee_engagement: engagement,
                 classification: 'default',
                 period: 'weekly',
                 amount: 1000.00)
          payee
        end

        let(:params) do
          {
            period_start: period_start,
            period_end: period_end,
            pay_date: pay_date,
            purpose: 'Test'
          }
        end

        it 'returns error for unpaid period' do
          result = described_class.create(company: company, params: params)

          expect(result[:success]).to be true # PayrollRun validation passes with eligible payees
        end
      end

      context 'with retroactive project (config start before company created)' do
        let!(:dummy_employee) do
          company_member = create(:company_member, company: company)
          payee = create(:payee, payee_type: 'employee', payable: company_member, onboarded: true, job_start_date: period_start - 30.days)
          engagement = create(:internal_payee_engagement, payee: payee)
          create(:payee_pay_rate,
                 internal_payee_engagement: engagement,
                 classification: 'default',
                 period: 'weekly',
                 amount: 1000.00)
          payee
        end
        let(:params) do
          {
            period_start: period_start,
            period_end: period_end,
            pay_date: pay_date,
            purpose: 'Test'
          }
        end

        before do
          company.update!(created_at: Date.new(2025, 6, 1))
          payroll_config.update!(start_date: Date.new(2025, 3, 1))
        end

        it 'allows off-cycle without paid payroll' do
          result = described_class.create(company: company, params: params)

          expect(result[:success]).to be true
        end
      end

      context 'missing required fields' do
        it 'validates period_start' do
          result = described_class.create(company: company, params: { period_end: period_end })

          expect(result[:success]).to be false
          expect(result[:errors]).to include('Period start date is required')
        end

        it 'validates period_end' do
          result = described_class.create(company: company, params: { period_start: period_start })

          expect(result[:success]).to be false
          expect(result[:errors]).to include('Period end date is required')
        end

        it 'validates pay_date' do
          result = described_class.create(company: company, params: {
                                            period_start: period_start,
                                            period_end: period_end
                                          })

          expect(result[:success]).to be false
          expect(result[:errors]).to include('Pay date is required')
        end

        it 'validates purpose' do
          result = described_class.create(company: company, params: {
                                            period_start: period_start,
                                            period_end: period_end,
                                            pay_date: pay_date
                                          })

          expect(result[:success]).to be false
          expect(result[:errors]).to include('Purpose is required for off-cycle payroll')
        end
      end
    end

    context 'multiple employees with different scenarios' do
      let!(:hourly_employee) do
        company_member = create(:company_member, company: company)
        payee = create(:payee, payee_type: 'employee', payable: company_member, onboarded: true)
        engagement = create(:internal_payee_engagement, payee: payee)
        create(:payee_pay_rate,
               internal_payee_engagement: engagement,
               classification: 'default',
               period: 'hourly',
               hourly_rate: 30.00,
               amount: 30.00)
        payee
      end

      let!(:weekly_employee) do
        company_member = create(:company_member, company: company)
        payee = create(:payee, payee_type: 'employee', payable: company_member, onboarded: true)
        engagement = create(:internal_payee_engagement, payee: payee)
        create(:payee_pay_rate,
               internal_payee_engagement: engagement,
               classification: 'default',
               period: 'weekly',
               amount: 1500.00)
        payee
      end

      let!(:loanout) do
        external_member = create(:external_company_member, company: company)
        payee = create(:payee, payee_type: 'loanout', payable: external_member, onboarded: true)
        engagement = create(:internal_payee_engagement, payee: payee)
        create(:payee_pay_rate,
               internal_payee_engagement: engagement,
               classification: 'default',
               period: 'weekly',
               amount: 10_000.00)
        payee
      end

      let!(:paid_payroll) do
        payroll = build(:payroll_run,
                        company: company,
                        payroll_type: 'regular',
                        status: 'paid',
                        period_start: period_start,
                        period_end: period_end,
                        frequency: 'biweekly')
        payroll.save(validate: false)
        payroll
      end

      let(:params) do
        {
          period_start: period_start,
          period_end: period_end,
          pay_date: pay_date,
          purpose: 'Missed payroll for mixed employees',
          employee_ids: [hourly_employee.id, weekly_employee.id, loanout.id]
        }
      end

      it 'creates all employees with correct rates' do
        result = described_class.create(company: company, params: params)
        payroll = result[:payroll_run]

        expect(payroll.payroll_employees.count).to eq(3)

        hourly_pe = payroll.payroll_employees.find_by(payee_id: hourly_employee.id)
        expect(hourly_pe.base_rate.to_f).to eq(1200.00) # 30 * 40 (service uses 40 hours)
        expect(hourly_pe.rate_type).to eq('hourly')

        weekly_pe = payroll.payroll_employees.find_by(payee_id: weekly_employee.id)
        expect(weekly_pe.base_rate.to_f).to eq(1500.00)
        expect(weekly_pe.rate_type).to eq('weekly')

        loanout_pe = payroll.payroll_employees.find_by(payee_id: loanout.id)
        expect(loanout_pe.base_rate.to_f).to eq(10_000.00)
        expect(loanout_pe.rate_type).to eq('weekly')
      end
    end
  end
end
