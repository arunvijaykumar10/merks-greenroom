require 'rails_helper'

RSpec.describe PayrollLineItem, type: :model do
  describe '#populate_line_item_data!' do
    let(:company) { create(:company) }
    let(:payroll_run) do
      run = build(:payroll_run, company: company)
      run.save(validate: false)
      run
    end

    context 'for PayrollEmployee' do
      let(:company_member) { create(:company_member, company: company) }
      let(:employee_payee) { create(:payee, :employee, payable: company_member) }
      let(:payroll_employee) do
        employee = build(:payroll_employee, payroll_run: payroll_run, payee: employee_payee, base_rate: 2000.0)
        employee.save(validate: false)
        employee
      end
      let(:line_item) { create(:payroll_line_item, payrollable: payroll_employee) }

      before do
        # Create allowances and reimbursements with proper associations
        allowance = build(:payroll_allowance, payroll_employee: payroll_employee, payroll_line_item: line_item,
                                              allowance_type: 'Travel Allowance', amount: 100.0, cost_code: 'TRAVEL')
        allowance.save(validate: false)
        reimbursement = build(:payroll_reimbursement, reimbursable: payroll_employee,
                                                      reimbursement_type: 'Meal Reimbursement', amount: 50.0, cost_code: 'MEALS')
        reimbursement.save(validate: false)
      end

      it 'includes allowances and reimbursements in additions data' do
        line_item.populate_line_item_data!

        data = line_item.line_item_data
        additions = data['additions']

        expect(additions['total']).to eq(150.0)
        expect(additions['breakdowns']).to include(
          hash_including('category' => 'Travel', 'amount' => '100.0', 'cost_code' => 'TRAVEL')
        )
        expect(additions['breakdowns']).to include(
          hash_including('category' => 'Meal Reimbursement', 'amount' => '50.0', 'cost_code' => 'MEALS')
        )
      end
    end

    context 'for PayrollThirdParty' do
      let(:contractor_payee) { create(:payee, :contractor) }
      let(:payroll_third_party) do
        third_party = build(:payroll_third_party, payroll_run: payroll_run, payee: contractor_payee,
                                                  third_party_type: 'contractor', amount: 1500.0)
        third_party.save(validate: false)
        third_party
      end
      let(:line_item) { create(:payroll_line_item, payrollable: payroll_third_party) }

      before do
        # Create reimbursements for third party
        create(:payroll_reimbursement, reimbursable: payroll_third_party,
                                       reimbursement_type: 'Equipment Reimbursement', amount: 200.0, cost_code: 'EQUIP')
        create(:payroll_reimbursement, reimbursable: payroll_third_party, reimbursement_type: 'Travel Reimbursement',
                                       amount: 75.0, cost_code: 'TRAVEL')
      end

      it 'includes reimbursements in additions data' do
        line_item.populate_line_item_data!

        data = line_item.line_item_data
        additions = data['additions']

        expect(additions['total']).to eq(275.0)
        expect(additions['breakdowns']).to include(
          hash_including('category' => 'Equipment Reimbursement', 'amount' => '200.0', 'cost_code' => 'EQUIP')
        )
        expect(additions['breakdowns']).to include(
          hash_including('category' => 'Travel Reimbursement', 'amount' => '75.0', 'cost_code' => 'TRAVEL')
        )
      end
    end

    context 'for PayrollOneTimePayee' do
      let(:payroll_one_time_payee) do
        one_time_payee = build(:payroll_one_time_payee, payroll_run: payroll_run, company_name: 'Test Vendor',
                                                        amount: 800.0)
        one_time_payee.save(validate: false)
        one_time_payee
      end
      let(:line_item) { create(:payroll_line_item, payrollable: payroll_one_time_payee) }

      before do
        # Create reimbursements for one-time payee
        create(:payroll_reimbursement, reimbursable: payroll_one_time_payee, reimbursement_type: 'Service Fee',
                                       amount: 120.0, cost_code: 'SERVICE')
      end

      it 'includes reimbursements in additions data' do
        line_item.populate_line_item_data!

        data = line_item.line_item_data
        additions = data['additions']

        expect(additions['total']).to eq(120.0)
        expect(additions['breakdowns']).to include(
          hash_including('category' => 'Service Fee (One-time)', 'amount' => '120.0', 'cost_code' => 'SERVICE')
        )
      end
    end
  end
end
