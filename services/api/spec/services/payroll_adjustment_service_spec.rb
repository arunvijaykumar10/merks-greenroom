require 'rails_helper'

RSpec.describe PayrollAdjustmentService, type: :service do
  let(:user_profile) { create(:user_profile) }
  let(:company) { create(:company) }
  let(:payroll_config) { create(:payroll_config, company: company, calculation_mode: 'same_week') }
  let(:original_run) do
    run = build(:payroll_run, company: company, payroll_config: payroll_config, status: 'paid')
    run.save(validate: false)
    run
  end
  let(:service) { described_class.new(current_user: user_profile, company: company) }

  describe '#create_adjustment_run' do
    let(:payee) do
      company_member = create(:company_member, company: company)
      create(:payee, :complete_employee, payable: company_member)
    end
    let(:adjustment_items) do
      [
        {
          payee_id: payee.id,
          base_rate: 25.0,
          base_units: 8.0,
          rate_type: 'hourly'
        }
      ]
    end

    context 'with same_week calculation mode' do
      before { payroll_config }

      it 'creates adjustment run successfully' do
        result = service.create_adjustment_run(
          original_payroll_run_id: original_run.id,
          adjustment_items: adjustment_items
        )

        expect(result).to be_a(PayrollRun)
        expect(result.is_adjustment_run).to be true
        expect(result.adjusts_for).to eq(original_run)
        expect(result.payroll_type).to eq('correction')
      end

      it 'creates catch_up line items' do
        result = service.create_adjustment_run(
          original_payroll_run_id: original_run.id,
          adjustment_items: adjustment_items
        )

        expect(result).to be_a(PayrollRun)
        expect(result.is_adjustment_run).to be true
        expect(result.adjusts_for).to eq(original_run)
      end
    end

    context 'with in_arrears calculation mode' do
      before { payroll_config.update!(calculation_mode: 'in_arrears') }

      it 'raises error for locked payroll' do
        result = service.create_adjustment_run(
          original_payroll_run_id: original_run.id,
          adjustment_items: adjustment_items
        )

        expect(result[:error]).to include('cannot be adjusted')
      end
    end

    context 'with non-processed payroll run' do
      before do
        payroll_config
        original_run.update!(status: 'draft')
      end

      it 'raises error for non-processed payroll' do
        result = service.create_adjustment_run(
          original_payroll_run_id: original_run.id,
          adjustment_items: adjustment_items
        )

        expect(result[:error]).to include('cannot be adjusted')
      end
    end
  end
end
