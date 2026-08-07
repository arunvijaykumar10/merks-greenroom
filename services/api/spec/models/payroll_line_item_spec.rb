require 'rails_helper'

RSpec.describe PayrollLineItem, type: :model do
  describe 'associations' do
    it { is_expected.to belong_to(:payrollable) }
  end

  describe 'validations' do
    it { is_expected.to validate_presence_of(:category) }
  end

  describe WITH_PAYROLL_EMPLOYEE do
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
    let(:employee_line_item) do
      item = build(:payroll_line_item, payrollable: payroll_employee, category: 'Non-Union')
      item.save(validate: false)
      item
    end

    it 'creates line item for employee' do
      expect(employee_line_item.payrollable).to eq(payroll_employee)
      expect(employee_line_item.payrollable_type).to eq('PayrollEmployee')
    end

    it 'returns payroll run from employee' do
      expect(employee_line_item.payroll_run).to eq(payroll_employee.payroll_run)
    end

    it 'sets category from employee classification' do
      employee_line_item.send(:set_category_from_payrollable)
      expect(employee_line_item.category).to eq('employee')
    end
  end

  describe WITH_PAYROLL_THIRD_PARTY do
    let(:payroll_run) do
      run = build(:payroll_run)
      run.save(validate: false)
      run
    end
    let(:payroll_third_party) do
      third_party = build(:payroll_third_party, payroll_run: payroll_run)
      third_party.save(validate: false)
      third_party
    end
    let(:third_party_line_item) do
      item = build(:payroll_line_item, payrollable: payroll_third_party, category: 'Contractor')
      item.save(validate: false)
      item
    end

    it 'creates line item for third party' do
      expect(third_party_line_item.payrollable).to eq(payroll_third_party)
      expect(third_party_line_item.payrollable_type).to eq('PayrollThirdParty')
    end

    it 'returns payroll run from third party' do
      expect(third_party_line_item.payroll_run).to eq(payroll_third_party.payroll_run)
    end

    it 'sets category from third party type' do
      third_party_line_item.send(:set_category_from_payrollable)
      expect(third_party_line_item.category).to eq(payroll_third_party.third_party_type.titleize)
    end
  end

  describe 'with PayrollOneTimePayee' do
    let(:payroll_run) do
      run = build(:payroll_run)
      run.save(validate: false)
      run
    end
    let(:payroll_one_time_payee) do
      one_time_payee = build(:payroll_one_time_payee, payroll_run: payroll_run)
      one_time_payee.save(validate: false)
      one_time_payee
    end
    let(:one_time_line_item) do
      item = build(:payroll_line_item, payrollable: payroll_one_time_payee, category: ONE_TIME_BILLS)
      item.save(validate: false)
      item
    end

    it 'creates line item for one time payee' do
      expect(one_time_line_item.payrollable).to eq(payroll_one_time_payee)
      expect(one_time_line_item.payrollable_type).to eq('PayrollOneTimePayee')
    end

    it 'returns payroll run from one time payee' do
      expect(one_time_line_item.payroll_run).to eq(payroll_one_time_payee.payroll_run)
    end

    it 'sets category to One Time Bills' do
      one_time_line_item.send(:set_category_from_payrollable)
      expect(one_time_line_item.category).to eq(ONE_TIME_BILLS)
    end
  end

  describe 'scopes' do
    let(:payroll_run) do
      run = build(:payroll_run)
      run.save(validate: false)
      run
    end
    let!(:employee_item) do
      employee = build(:payroll_employee, payroll_run: payroll_run)
      employee.save(validate: false)
      item = build(:payroll_line_item, payrollable: employee, category: 'employee')
      item.save(validate: false)
      item
    end
    let!(:third_party_item) do
      third_party = build(:payroll_third_party, payroll_run: payroll_run)
      third_party.save(validate: false)
      item = build(:payroll_line_item, payrollable: third_party, category: 'Vendor')
      item.save(validate: false)
      item
    end
    let!(:one_time_item) do
      one_time_payee = build(:payroll_one_time_payee, payroll_run: payroll_run)
      one_time_payee.save(validate: false)
      item = build(:payroll_line_item, payrollable: one_time_payee, category: ONE_TIME_BILLS)
      item.save(validate: false)
      item
    end

    it 'filters by category' do
      expect(described_class.by_category('employee')).to include(employee_item)
      expect(described_class.by_category('Vendor')).to include(third_party_item)
      expect(described_class.by_category(ONE_TIME_BILLS)).to include(one_time_item)
    end

    it 'filters by payrollable type' do
      expect(described_class.employees).to include(employee_item)
      expect(described_class.third_parties).to include(third_party_item)
      expect(described_class.one_time_payees).to include(one_time_item)
    end

    it 'has current_period scope' do
      expect(described_class).to respond_to(:current_period)
    end

    it 'has catch_up scope' do
      expect(described_class).to respond_to(:catch_up)
    end
  end

  describe '#should_populate_data?' do
    let(:payroll_run) { double('payroll_run') }
    let(:line_item) { build(:payroll_line_item) }

    before do
      allow(line_item).to receive(:payroll_run).and_return(payroll_run)
    end

    context WITH_PAYROLL_EMPLOYEE do
      let(:payroll_employee) { build(:payroll_employee) }
      let(:line_item) { build(:payroll_line_item, payrollable: payroll_employee) }

      it 'returns true when payroll run is not completed' do
        allow(payroll_run).to receive(:status).and_return('processing')
        expect(line_item.send(:should_populate_data?)).to be true
      end

      it 'returns false when payroll run is completed' do
        allow(payroll_run).to receive(:status).and_return('completed')
        expect(line_item.send(:should_populate_data?)).to be false
      end
    end

    context WITH_PAYROLL_THIRD_PARTY do
      let(:payroll_third_party) { build(:payroll_third_party) }
      let(:line_item) { build(:payroll_line_item, payrollable: payroll_third_party) }

      it 'returns true when payroll run is not completed' do
        allow(payroll_run).to receive(:status).and_return('processing')
        expect(line_item.send(:should_populate_data?)).to be true
      end
    end

    context 'with PayrollOneTimePayee' do
      let(:payroll_one_time_payee) { build(:payroll_one_time_payee) }
      let(:line_item) { build(:payroll_line_item, payrollable: payroll_one_time_payee) }

      it 'returns true for PayrollOneTimePayee' do
        allow(payroll_run).to receive(:status).and_return('processing')
        expect(line_item.send(:should_populate_data?)).to be true
      end
    end
  end

  describe '#validate_line_item_data_format' do
    let(:line_item) { build(:payroll_line_item) }

    context 'with blank line_item_data' do
      it 'does not add errors' do
        line_item.line_item_data = nil
        line_item.send(:validate_line_item_data_format)
        expect(line_item.errors[:line_item_data]).to be_empty
      end
    end

    context 'with missing required keys' do
      it 'adds error for missing keys' do
        line_item.line_item_data = { 'id' => 1 }
        line_item.send(:validate_line_item_data_format)
        expect(line_item.errors[:line_item_data]).to include('missing required key: payee_id')
      end
    end

    context 'with valid required keys' do
      let(:valid_data) do
        {
          'id' => 1,
          'payee_id' => 1,
          'full_name' => 'Test',
          'payee_type' => 'employee',
          'department' => 'IT',
          'wages' => {},
          'deductions' => {},
          'additions' => {},
          'taxes' => 0,
          'net_pay' => 100
        }
      end

      it 'does not add errors' do
        line_item.line_item_data = valid_data
        line_item.send(:validate_line_item_data_format)
        expect(line_item.errors[:line_item_data]).to be_empty
      end
    end

    context 'with invalid wages structure' do
      let(:invalid_wages_data) do
        {
          'id' => 1,
          'payee_id' => 1,
          'full_name' => 'Test',
          'payee_type' => 'employee',
          'department' => 'IT',
          'wages' => { 'salary' => 100 },
          'deductions' => {},
          'additions' => {},
          'taxes' => 0,
          'net_pay' => 100
        }
      end

      it 'adds error for invalid wages structure' do
        line_item.line_item_data = invalid_wages_data
        line_item.send(:validate_line_item_data_format)
        expect(line_item.errors[:line_item_data]).to include('wages must contain salary, salary_adjustments, and increments')
      end
    end
  end

  describe '#populate_line_item_data!' do
    let(:line_item) { build(:payroll_line_item) }

    context WITH_PAYROLL_EMPLOYEE do
      let(:line_item) { build(:payroll_line_item, :employee) }

      it 'calls populate_employee_data!' do
        expect(line_item).to receive(:populate_employee_data!)
        line_item.populate_line_item_data!
      end
    end

    context WITH_PAYROLL_THIRD_PARTY do
      let(:line_item) { build(:payroll_line_item, :third_party) }

      it 'calls populate_third_party_data!' do
        expect(line_item).to receive(:populate_third_party_data!)
        line_item.populate_line_item_data!
      end
    end

    context 'with unsupported payrollable type' do
      let(:line_item) { build(:payroll_line_item) }

      it 'raises error for unsupported type' do
        allow(line_item).to receive(:payrollable).and_return(Object.new)
        expect { line_item.populate_line_item_data! }.to raise_error(/Unsupported payrollable type/)
      end
    end
  end

  describe '#populate_third_party_data!' do
    let(:line_item) { build(:payroll_line_item) }
    let(:payrollable) { double('payrollable') }
    let(:payee) { double('payee') }

    before do
      allow(payrollable).to receive(:payee).and_return(payee)
      allow(line_item).to receive_messages(payrollable: payrollable, id: 1,
                                           build_third_party_additions_data: { total: 0.0, breakdowns: [] })
      allow(line_item).to receive(:update_column)
    end

    context 'with BusinessProfile payable type' do
      it 'populates data with company name from business profile' do
        business_profile = double('business_profile', company_name: ABC_CORP)
        allow(payee).to receive_messages(payable_type: 'BusinessProfile', payable: business_profile, id: 2,
                                         full_name: ABC_CORP, payee_type: 'contractor')
        allow(payrollable).to receive_messages(third_party_type: 'vendor', purpose: 'services', amount: 1000.0,
                                               percentage: 10.0)

        expected_data = hash_including(
          id: 1,
          payee_id: 2,
          first_name: '',
          last_name: '',
          full_name: ABC_CORP,
          company_name: ABC_CORP,
          payee_type: 'contractor',
          third_party_type: 'vendor',
          purpose: 'services',
          amount: 1000.0,
          percentage: 10.0,
          net_pay: 1000.0
        )

        expect(line_item).to receive(:update_column).with(:line_item_data, expected_data)
        line_item.send(:populate_third_party_data!)
      end
    end

    context 'with ExternalCompanyMember payable type' do
      it 'populates data with company name from external member business profile' do
        business_profile = double('business_profile', company_name: 'XYZ Ltd')
        external_member = double('external_member', business_profile: business_profile)
        allow(payee).to receive_messages(payable_type: 'ExternalCompanyMember', payable: external_member, id: 3,
                                         full_name: 'John Doe', payee_type: 'contractor')
        allow(payrollable).to receive_messages(third_party_type: 'freelancer', purpose: 'consulting', amount: nil,
                                               percentage: nil)

        expected_data = hash_including(
          company_name: 'XYZ Ltd',
          amount: 0.0,
          percentage: 0.0,
          net_pay: 0.0
        )

        expect(line_item).to receive(:update_column).with(:line_item_data, expected_data)
        line_item.send(:populate_third_party_data!)
      end
    end

    context 'with other payable type' do
      it 'populates data with empty company name' do
        allow(payee).to receive_messages(payable_type: 'Other', payable: nil, id: 4, full_name: 'Other Entity',
                                         payee_type: 'other')
        allow(payrollable).to receive_messages(third_party_type: 'misc', purpose: 'other', amount: 500.0,
                                               percentage: 5.0)

        expected_data = hash_including(
          company_name: '',
          taxes: { total: 0.0, breakdowns: [] }
        )

        expect(line_item).to receive(:update_column).with(:line_item_data, expected_data)
        line_item.send(:populate_third_party_data!)
      end
    end
  end

  describe '#populate_employee_data!' do
    let(:line_item) { build(:payroll_line_item) }
    let(:payrollable) { double('payrollable') }
    let(:payee) { double('payee') }

    before do
      allow(payrollable).to receive(:payee).and_return(payee)
      allow(line_item).to receive_messages(payrollable: payrollable, id: 1)
      allow(line_item).to receive(:update_column)
    end

    it 'raises error when base_rate is zero' do
      allow(payrollable).to receive(:base_rate).and_return(0.0)
      allow(payee).to receive(:full_name).and_return(JOHN_DOE)

      expect do
        line_item.send(:populate_employee_data!)
      end.to raise_error(/Pay rate must be greater than 0 for payee: #{JOHN_DOE}/o)
    end

    it 'raises error when base_rate is nil' do
      allow(payrollable).to receive(:base_rate).and_return(nil)
      allow(payee).to receive(:full_name).and_return('Jane Smith')

      expect do
        line_item.send(:populate_employee_data!)
      end.to raise_error(/Pay rate must be greater than 0 for payee: Jane Smith/)
    end

    it 'populates employee data correctly with CompanyMember payable' do
      profile = double('profile', first_name: 'John', last_name: 'Doe', ssn: '123-45-6789')
      payable = double('payable', profile: profile)
      engagement = double('engagement')
      union_config = double('union_config')
      union = double('union', name: 'IATSE')
      job_title = double('job_title', name: 'Director')
      selected_pay_rate = double('selected_pay_rate', earning_code: 'hourly')

      allow(payee).to receive_messages(payable_type: 'CompanyMember', payable: payable,
                                       internal_payee_engagement: engagement, id: 2, full_name: JOHN_DOE, payee_type: 'employee')
      allow(payrollable).to receive_messages(base_rate: 25.0, selected_pay_rate: selected_pay_rate, net_pay: 2000.0)
      allow(engagement).to receive(:payee_union_config).and_return(union_config)
      allow(union_config).to receive_messages(union: union, job_title: job_title)

      allow(line_item).to receive_messages(calculate_gross_salary: 2500.0,
                                           build_wages_data: { salary: { 'hourly' => 25.0 } }, build_deductions_data: { total: 300.0 }, build_additions_data: { total: 200.0 }, build_employer_fringe_data: { total: 0, breakdowns: [] }, build_taxes_data: { total: 0, breakdowns: [] })

      expect(line_item).to receive(:update_column).with(:line_item_data, kind_of(Hash))
      line_item.send(:populate_employee_data!)
    end

    it 'handles nil values with defaults' do
      allow(payee).to receive_messages(payable_type: 'Other', payable: nil, internal_payee_engagement: nil, id: 3,
                                       full_name: 'External Worker', payee_type: 'contractor')
      allow(payrollable).to receive_messages(base_rate: 50.0, selected_pay_rate: nil, net_pay: nil)

      allow(line_item).to receive_messages(calculate_gross_salary: 50.0, build_wages_data: {},
                                           build_deductions_data: {}, build_additions_data: {})

      expected_data = hash_including(
        first_name: '',
        last_name: '',
        department: 'Non-Union',
        job_title: '',
        ssn: '',
        net_pay: 0.0
      )

      expect(line_item).to receive(:update_column).with(:line_item_data, expected_data)
      line_item.send(:populate_employee_data!)
    end
  end

  describe '#recalculate!' do
    let(:payroll_run) { build(:payroll_run) }
    let(:payrollable) { double('payrollable') }
    let(:line_item) { build(:payroll_line_item) }

    before do
      allow(line_item).to receive_messages(payrollable: payrollable, payroll_run: payroll_run)
      allow(PayrollSummary).to receive(:generate_for_payroll_run)
    end

    it 'calls recalculate! on payrollable when it responds to the method' do
      allow(payrollable).to receive(:respond_to?).and_return(true)
      allow(payrollable).to receive(:recalculate!)
      expect(payrollable).to receive(:recalculate!)
      line_item.recalculate!
    end

    it 'does not call recalculate! when payrollable does not respond to the method' do
      allow(payrollable).to receive(:respond_to?).and_return(false)
      expect(payrollable).not_to receive(:recalculate!)
      line_item.recalculate!
    end
  end

  describe '#catch_up?' do
    let(:line_item) { build(:payroll_line_item) }

    it 'returns true when calculation_context is catch_up' do
      allow(line_item).to receive(:calculation_context).and_return('catch_up')
      expect(line_item.catch_up?).to be true
    end

    it 'returns false when calculation_context is not catch_up' do
      allow(line_item).to receive(:calculation_context).and_return('current_period')
      expect(line_item.catch_up?).to be false
    end
  end

  describe '#current_period?' do
    let(:line_item) { build(:payroll_line_item) }

    it 'returns true when calculation_context is current_period' do
      allow(line_item).to receive(:calculation_context).and_return('current_period')
      expect(line_item.current_period?).to be true
    end

    it 'returns false when calculation_context is not current_period' do
      allow(line_item).to receive(:calculation_context).and_return('catch_up')
      expect(line_item.current_period?).to be false
    end
  end

  describe 'private methods' do
    let(:line_item) { build(:payroll_line_item) }

    describe '#calculate_gross_salary' do
      it 'responds to calculate_gross_salary' do
        expect(line_item.private_methods).to include(:calculate_gross_salary)
      end

      it 'calculates gross salary correctly' do
        payrollable = double('payrollable')
        salary_adj1 = double('adj1', calculated_amount: 20.0, amount: 20.0)
        salary_adj2 = double('adj2', calculated_amount: 5.0, amount: 5.0)
        increment1 = double('inc1', amount: 20.0)
        increment2 = double('inc2', amount: 15.0)

        allow(payrollable).to receive(:base_rate).and_return(100.0)
        allow(line_item).to receive_messages(payrollable: payrollable,
                                             payroll_salary_adjustments: [salary_adj1, salary_adj2], payroll_increments: [increment1, increment2])

        result = line_item.send(:calculate_gross_salary)
        expect(result).to eq(160.0) # 100 + (20 + 5) + (20 + 15)
      end

      it 'handles nil base_rate' do
        payrollable = double('payrollable')
        allow(payrollable).to receive(:base_rate).and_return(nil)
        allow(line_item).to receive_messages(payrollable: payrollable, payroll_salary_adjustments: [],
                                             payroll_increments: [])

        result = line_item.send(:calculate_gross_salary)
        expect(result).to eq(0.0)
      end
    end

    describe '#build_wages_data' do
      it 'responds to build_wages_data' do
        expect(line_item.private_methods).to include(:build_wages_data)
      end

      it 'builds wages data correctly' do
        payrollable = double('payrollable')
        category = double('category', name: 'overtime')
        adj1 = double('adj1', salary_adjustment_category: category, rate: 15.0, units: 2.0, calculated_amount: 30.0,
                              amount: 30.0, cost_code: 'OT')
        adj2 = double('adj2', salary_adjustment_category: nil, rate: 10.0, units: 1.0, calculated_amount: 10.0,
                              amount: 10.0, cost_code: 'REG')
        inc1 = double('inc1', increment_type: 'bonus', rate: 25.0, units: 1.0, amount: 25.0, cost_code: 'BONUS')

        allow(payrollable).to receive(:base_rate).and_return(100.0)
        allow(line_item).to receive_messages(payrollable: payrollable, payroll_salary_adjustments: [adj1, adj2],
                                             payroll_increments: [inc1])

        result = line_item.send(:build_wages_data, 'salary_performance')

        expect(result[:salary]).to eq({ 'salary_performance' => 100.0 })
        expect(result[:salary_adjustments][:breakdowns]).to eq([
                                                                 { category: 'overtime', rate: 15.0, units: 2.0,
                                                                   amount: 30.0, cost_code: 'OT' },
                                                                 { category: nil, rate: 10.0, units: 1.0, amount: 10.0,
                                                                   cost_code: 'REG' }
                                                               ])
        expect(result[:increments][:breakdowns]).to eq([
                                                         { category: 'bonus', rate: 25.0, units: 1.0, amount: 25.0,
                                                           cost_code: 'BONUS' }
                                                       ])
      end

      it 'handles nil base_rate' do
        payrollable = double('payrollable')
        allow(payrollable).to receive(:base_rate).and_return(nil)
        allow(line_item).to receive_messages(payrollable: payrollable, payroll_salary_adjustments: [],
                                             payroll_increments: [])

        result = line_item.send(:build_wages_data, 'hourly')
        expect(result[:salary]).to eq({ 'hourly' => 0.0 })
      end
    end

    describe '#build_deductions_data' do
      it 'responds to build_deductions_data' do
        expect(line_item.private_methods).to include(:build_deductions_data)
      end

      it 'builds deductions data correctly' do
        ded1 = double('ded1', deduction_type: 'tax', rate: 10.0, units: 1.0, amount: 50.0)
        ded2 = double('ded2', deduction_type: 'insurance', rate: 20.0, units: 2.0, amount: 30.0)

        allow(line_item).to receive(:payroll_deductions).and_return([ded1, ded2])

        result = line_item.send(:build_deductions_data)
        expect(result[:total]).to eq(80.0)
        expect(result[:breakdowns]).to eq([
                                            { category: 'tax', rate: 10.0, units: 1.0, amount: 50.0, cost_code: nil },
                                            { category: 'insurance', rate: 20.0, units: 2.0, amount: 30.0,
                                              cost_code: nil }
                                          ])
      end
    end

    describe '#build_additions_data' do
      it 'responds to build_additions_data' do
        expect(line_item.private_methods).to include(:build_additions_data)
      end

      it 'builds additions data correctly' do
        allowance = double('allowance', allowance_type: 'bonus', amount: 100.0, cost_code: 'BONUS')
        reimbursement = double('reimbursement', reimbursement_type: 'travel', amount: 50.0, cost_code: nil)
        payrollable = double('payrollable')

        allow(line_item).to receive(:payrollable).and_return(payrollable)
        allow(payrollable).to receive_messages(payroll_allowances: [allowance], payroll_reimbursements: [reimbursement])

        result = line_item.send(:build_additions_data)
        expect(result[:total]).to eq(150.0)
        expect(result[:breakdowns]).to eq([
                                            { category: 'bonus', amount: 100.0, cost_code: 'BONUS' },
                                            { category: 'travel', amount: 50.0, cost_code: nil }
                                          ])
      end
    end

    describe '#build_third_party_additions_data' do
      it 'responds to build_third_party_additions_data' do
        expect(line_item.private_methods).to include(:build_third_party_additions_data)
      end

      it 'builds third party additions data correctly' do
        reimb1 = double('reimb1', reimbursement_type: 'travel', amount: 100.0, cost_code: 'TRAVEL')
        reimb2 = double('reimb2', reimbursement_type: 'meals', amount: 50.0, cost_code: nil)
        payrollable = double('payrollable')

        allow(line_item).to receive(:payrollable).and_return(payrollable)
        allow(PayrollReimbursement).to receive(:where).with(reimbursable: payrollable).and_return([reimb1, reimb2])

        result = line_item.send(:build_third_party_additions_data)
        expect(result[:total]).to eq(150.0)
        expect(result[:breakdowns]).to eq([
                                            { category: 'travel', amount: 100.0, cost_code: 'TRAVEL' },
                                            { category: 'meals', amount: 50.0, cost_code: nil }
                                          ])
      end

      it 'handles empty reimbursements' do
        payrollable = double('payrollable')
        allow(line_item).to receive(:payrollable).and_return(payrollable)
        allow(PayrollReimbursement).to receive(:where).with(reimbursable: payrollable).and_return([])

        result = line_item.send(:build_third_party_additions_data)
        expect(result[:total]).to eq(0.0)
        expect(result[:breakdowns]).to eq([])
      end
    end
  end
end
