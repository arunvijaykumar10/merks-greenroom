require 'rails_helper'

RSpec.describe EmployerFringe, type: :model do
  let(:company) { create(:company) }
  let(:payroll_run) do
    run = build(:payroll_run, company: company)
    run.save(validate: false)
    run
  end
  let(:contractor_payee) { create(:payee, :contractor) }
  let(:payroll_third_party) do
    third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: contractor_payee,
                                              third_party_type: 'contractor', amount: 1000.0)
    third_party.save(validate: false)
    third_party
  end
  let(:payroll_line_item) { payroll_third_party.payroll_line_items.first }

  describe 'Greenroom fee calculation for contractors' do
    context 'when contractor has amount set' do
      it 'calculates Greenroom fee based on contractor amount' do
        employer_fringe = payroll_line_item.employer_fringes.create!(
          fringe_type: 'greenroom_fee',
          rate: 0.5,
          calculation_basis: 'gross_wages'
        )

        expect(employer_fringe.calculated_amount).to eq(5.0) # 0.5% of 1000.0
      end
    end

    context 'when contractor has calculated_amount method' do
      before do
        allow(payroll_third_party).to receive(:calculated_amount).and_return(2000.0)
      end

      it 'uses calculated_amount for fee calculation' do
        employer_fringe = payroll_line_item.employer_fringes.create!(
          fringe_type: 'greenroom_fee',
          rate: 0.5,
          calculation_basis: 'gross_wages'
        )

        expect(employer_fringe.calculated_amount).to eq(10.0) # 0.5% of 2000.0
      end
    end

    context 'when contractor has no amount' do
      before do
        payroll_third_party.update!(amount: nil)
        allow(payroll_third_party).to receive(:calculated_amount).and_return(nil)
      end

      it 'calculates zero fee when no amount available' do
        employer_fringe = payroll_line_item.employer_fringes.create!(
          fringe_type: 'greenroom_fee',
          rate: 0.5,
          calculation_basis: 'gross_wages'
        )

        expect(employer_fringe.calculated_amount).to eq(0.0)
      end
    end

    context 'with different rate percentages' do
      it 'calculates fee with custom rate' do
        employer_fringe = payroll_line_item.employer_fringes.create!(
          fringe_type: 'greenroom_fee',
          rate: 1.0, # 1% instead of 0.5%
          calculation_basis: 'gross_wages'
        )

        expect(employer_fringe.calculated_amount).to eq(10.0) # 1% of 1000.0
      end
    end
  end

  describe 'automatic Greenroom fee creation for contractors' do
    it 'creates Greenroom fee when PayrollThirdParty is created' do
      expect(payroll_line_item.employer_fringes.where(fringe_type: 'greenroom_fee')).to exist
    end

    it 'creates Greenroom fee with correct attributes' do
      greenroom_fee = payroll_line_item.employer_fringes.find_by(fringe_type: 'greenroom_fee')

      expect(greenroom_fee.rate).to eq(0.5)
      expect(greenroom_fee.calculation_basis).to eq('gross_wages')
      expect(greenroom_fee.calculated_amount).to eq(5.0) # 0.5% of 1000.0
    end
  end
end
