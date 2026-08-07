require 'rails_helper'

RSpec.describe PayrollRun, type: :model do
  let(:company) { create(:company) }
  let(:payroll_config) { create(:payroll_config, company: company) }
  let(:payroll_run) do
    # Create eligible payee first to satisfy validation
    create(:payee, :complete_employee, payable: create(:company_member, company: company))
    create(:payroll_run, company: company, payroll_config: payroll_config)
  end

  describe 'Status validations' do
    it 'validates status is in allowed values' do
      expect(payroll_run).to be_valid

      payroll_run.status = 'invalid_status'
      expect(payroll_run).not_to be_valid
      expect(payroll_run.errors[:status]).to include('is not included in the list')
    end

    it 'allows all valid statuses' do
      PayrollStatuses::VALID_STATUSES.each do |status|
        payroll_run.status = status
        expect(payroll_run).to be_valid
      end
    end
  end

  describe 'Status query methods' do
    it 'returns correct status for draft' do
      payroll_run.status = 'draft'
      expect(payroll_run.draft?).to be true
      expect(payroll_run.pending?).to be false
    end

    it 'returns correct status for pending' do
      payroll_run.status = 'pending'
      expect(payroll_run.pending?).to be true
      expect(payroll_run.draft?).to be false
    end

    it 'returns correct status for processing' do
      payroll_run.status = 'processing'
      expect(payroll_run.processing?).to be true
      expect(payroll_run.pending?).to be false
    end

    it 'returns correct status for paid' do
      payroll_run.status = 'paid'
      expect(payroll_run.paid?).to be true
      expect(payroll_run.processing?).to be false
    end

    it 'returns correct status for partially_paid' do
      payroll_run.status = 'partially_paid'
      expect(payroll_run.partially_paid?).to be true
      expect(payroll_run.paid?).to be false
    end
  end

  describe 'Status transition methods' do
    describe '#submit_for_approval!' do
      context 'when status is draft' do
        before { payroll_run.update!(status: 'draft') }

        it 'transitions to pending' do
          payroll_run.submit_for_approval!
          expect(payroll_run.status).to eq('pending')
        end
      end

      context 'when status is not draft' do
        before { payroll_run.update!(status: 'pending') }

        it RAISES_ERROR do
          expect { payroll_run.submit_for_approval! }.to raise_error('Cannot submit payroll run from pending status')
        end
      end
    end

    describe '#start_processing!' do
      context 'when status is pending' do
        before { payroll_run.update!(status: 'pending') }

        it 'transitions to processing' do
          payroll_run.start_processing!
          expect(payroll_run.status).to eq('processing')
        end
      end

      context 'when status is not pending' do
        before { payroll_run.update!(status: 'draft') }

        it RAISES_ERROR do
          expect do
            payroll_run.start_processing!
          end.to raise_error('Cannot start processing payroll run from draft status')
        end
      end
    end

    describe '#mark_as_paid!' do
      context 'when status is processing' do
        before { payroll_run.update!(status: 'processing') }

        it 'transitions to paid' do
          payroll_run.mark_as_paid!
          expect(payroll_run.status).to eq('paid')
        end
      end

      context 'when status is not processing' do
        before { payroll_run.update!(status: 'pending') }

        it RAISES_ERROR do
          expect { payroll_run.mark_as_paid! }.to raise_error('Cannot mark payroll run as paid from pending status')
        end
      end
    end

    describe '#mark_as_partially_paid!' do
      context 'when status is processing' do
        before { payroll_run.update!(status: 'processing') }

        it 'transitions to partially_paid' do
          payroll_run.mark_as_partially_paid!
          expect(payroll_run.status).to eq('partially_paid')
        end
      end

      context 'when status is not processing' do
        before { payroll_run.update!(status: 'pending') }

        it RAISES_ERROR do
          expect do
            payroll_run.mark_as_partially_paid!
          end.to raise_error('Cannot mark payroll run as partially paid from pending status')
        end
      end
    end
  end

  describe 'Workflow validation' do
    it 'enforces correct workflow order' do
      payroll_run.update!(status: 'draft')

      # Cannot skip to processing from draft
      expect { payroll_run.start_processing! }.to raise_error(/Cannot start processing payroll run from draft status/)

      # Cannot skip to paid from draft
      expect { payroll_run.mark_as_paid! }.to raise_error(/Cannot mark payroll run as paid from draft status/)

      # Must go through pending first
      payroll_run.submit_for_approval!
      expect(payroll_run.status).to eq('pending')

      # Cannot go back to draft
      expect { payroll_run.submit_for_approval! }.to raise_error(/Cannot submit payroll run from pending status/)

      # Can proceed to processing
      payroll_run.start_processing!
      expect(payroll_run.status).to eq('processing')

      # Can mark as paid or partially paid
      payroll_run_copy = create(:payroll_run,
                                company: company,
                                payroll_config: payroll_config,
                                period_start: payroll_run.period_start + 7.days,
                                period_end: payroll_run.period_end + 7.days,
                                status: 'processing')

      payroll_run.mark_as_paid!
      expect(payroll_run.status).to eq('paid')

      payroll_run_copy.mark_as_partially_paid!
      expect(payroll_run_copy.status).to eq('partially_paid')
    end
  end
end
