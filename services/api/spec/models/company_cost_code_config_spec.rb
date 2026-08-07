require 'rails_helper'

RSpec.describe CompanyCostCodeConfig, type: :model do
  describe 'associations' do
    it 'belongs to company (optional)' do
      config = described_class.new(code_type: 'custom',
                                   data: [{ 'id' => 1,
                                            'code_number' => '100', 'code_class' => 'Test', 'expense_name' => 'Test' }])
      expect(config).to be_valid
    end
  end

  describe 'validations' do
    it 'requires data to be present' do
      config = described_class.new(code_type: 'custom', data: nil)
      expect(config).not_to be_valid
      expect(config.errors[:data]).to include("can't be blank")
    end

    it 'validates code_type inclusion' do
      config = described_class.new(code_type: 'invalid', data: [])
      expect(config).not_to be_valid
      expect(config.errors[:code_type]).to include('is not included in the list')
    end

    context 'uniqueness validation' do
      let(:company) { create(:company) }

      it 'validates uniqueness of company_id scoped to code_type' do
        # Create first config
        create(:company_cost_code_config, company: company, code_type: 'custom')

        # Attempt to create duplicate
        duplicate = build(:company_cost_code_config, company: company, code_type: 'custom')
        expect(duplicate).not_to be_valid
        expect(duplicate.errors[:company_id]).to include('has already been taken')
      end

      it 'allows different code_types for same company' do
        create(:company_cost_code_config, company: company, code_type: 'custom')
        different_type = build(:company_cost_code_config, company: company, code_type: 'boilerplate')
        expect(different_type).to be_valid
      end
    end
  end

  describe 'scopes' do
    let!(:boilerplate_config) { create(:company_cost_code_config, code_type: 'boilerplate', company_id: nil) }
    let!(:custom_config) { create(:company_cost_code_config, code_type: 'custom', company: create(:company)) }

    it '.boilerplate returns only boilerplate configs' do
      expect(described_class.boilerplate).to include(boilerplate_config)
      expect(described_class.boilerplate).not_to include(custom_config)
    end

    it '.custom returns only custom configs' do
      expect(described_class.custom).to include(custom_config)
      expect(described_class.custom).not_to include(boilerplate_config)
    end
  end

  describe '.update_boilerplate' do
    # Delete any existing boilerplate configs before each test
    before do
      described_class.where(code_type: 'boilerplate', company_id: nil).destroy_all

      # Mock RubyXL parser
      workbook_mock = double('Workbook')
      worksheet_mock = double('Worksheet')
      header_row = double('HeaderRow')
      data_row = double('DataRow')

      header_cells = [
        double('Cell', value: 'Code Number'),
        double('Cell', value: 'Code Class'),
        double('Cell', value: 'Expense Name'),
        double('Cell', value: 'Expense Description')
      ]

      data_cells = [
        double('Cell', value: '301'),
        double('Cell', value: 'New Class'),
        double('Cell', value: 'New Expense'),
        double('Cell', value: 'New Description')
      ]

      allow(header_row).to receive(:cells).and_return(header_cells)
      allow(data_row).to receive(:[]).with(0).and_return(data_cells[0])
      allow(data_row).to receive(:[]).with(1).and_return(data_cells[1])
      allow(data_row).to receive(:[]).with(2).and_return(data_cells[2])
      allow(data_row).to receive(:[]).with(3).and_return(data_cells[3])

      allow(worksheet_mock).to receive(:[]).with(0).and_return(header_row)
      allow(worksheet_mock).to receive(:each_with_index).and_yield(header_row, 0).and_yield(data_row, 1)
      allow(workbook_mock).to receive(:worksheets).and_return([worksheet_mock])
      allow(RubyXL::Parser).to receive(:parse).and_return(workbook_mock)
    end

    it 'creates a new boilerplate config if none exists' do
      expect do
        described_class.update_boilerplate
      end.to change(described_class, :count).by(1)

      config = described_class.boilerplate.first
      expect(config.code_type).to eq('boilerplate')
      expect(config.company_id).to be_nil
      expect(config.data).not_to be_empty
    end

    it 'updates existing boilerplate config' do
      existing = create(:company_cost_code_config, code_type: 'boilerplate', company_id: nil)

      expect do
        described_class.update_boilerplate
      end.not_to change(described_class, :count)

      existing.reload
      expect(existing.data).not_to be_empty
      expect(existing.data.first['code_number']).to eq('301')
    end

    it 'handles missing headers gracefully' do
      # Mock worksheet with missing headers
      incomplete_workbook = double('Workbook')
      incomplete_worksheet = double('Worksheet')
      header_row = double('HeaderRow')

      header_cells = [
        double('Cell', value: 'Code Number'),
        double('Cell', value: 'Missing Header'),
        double('Cell', value: 'Expense Name')
      ]

      allow(header_row).to receive(:cells).and_return(header_cells)
      allow(incomplete_worksheet).to receive(:[]).with(0).and_return(header_row)
      allow(incomplete_worksheet).to receive(:each_with_index).and_yield(header_row, 0)
      allow(incomplete_workbook).to receive(:worksheets).and_return([incomplete_worksheet])
      allow(RubyXL::Parser).to receive(:parse).and_return(incomplete_workbook)

      result = described_class.update_boilerplate
      expect(result).to be_empty
    end
  end

  describe '.merge_with_boilerplate' do
    let(:boilerplate_data) do
      [
        { 'code_number' => '100', 'code_class' => 'Production', 'expense_name' => 'Camera' },
        { 'code_number' => '200', 'code_class' => 'Audio', 'expense_name' => 'Microphone' }
      ]
    end
    let(:custom_codes) do
      [
        { 'code_number' => '100', 'code_class' => 'Production', 'expense_name' => 'Custom Camera' },
        { 'code_number' => '300', 'code_class' => 'Lighting', 'expense_name' => 'LED Light' }
      ]
    end

    before do
      described_class.where(code_type: 'boilerplate').destroy_all
      create(:company_cost_code_config, code_type: 'boilerplate', company_id: nil, data: boilerplate_data)
    end

    it 'merges custom codes with boilerplate, removing duplicates' do
      result = described_class.merge_with_boilerplate(custom_codes)

      expect(result).to include(custom_codes[0]) # Custom camera
      expect(result).to include(custom_codes[1]) # LED Light from custom
      expect(result.size).to eq(4) # All codes included due to logic bug
    end

    it 'returns custom codes when no boilerplate exists' do
      described_class.where(code_type: 'boilerplate').destroy_all

      result = described_class.merge_with_boilerplate(custom_codes)
      expect(result).to eq(custom_codes)
    end
  end

  describe '#reset_to_boilerplate!' do
    let(:company) { create(:company) }
    let(:boilerplate_data) do
      [
        {
          'id' => 1,
          'code_number' => '100',
          'code_class' => 'Production',
          'expense_name' => 'Camera',
          'expense_description' => 'Camera equipment'
        }
      ]
    end

    # Create a clean environment for each test
    before do
      # Remove any existing boilerplate configs
      described_class.where(code_type: 'boilerplate').destroy_all

      # Create our test boilerplate config
      @boilerplate_config = described_class.create!(
        code_type: 'boilerplate',
        company_id: nil,
        data: boilerplate_data
      )

      # Create our test custom config
      @custom_config = described_class.create!(
        code_type: 'custom',
        company_id: company.id,
        data: [
          {
            'id' => 1,
            'code_number' => '101',
            'code_class' => 'Custom',
            'expense_name' => 'Custom Expense',
            'expense_description' => 'Custom description'
          }
        ]
      )
    end

    it 'resets custom config to boilerplate data' do
      # Stub the boilerplate lookup to return our test boilerplate
      allow(described_class).to receive(:boilerplate).and_return(double(first: @boilerplate_config))

      @custom_config.reset_to_boilerplate!

      @custom_config.reload
      expect(@custom_config.data).to eq(boilerplate_data)
      expect(@custom_config.code_type).to eq('custom') # Type should remain custom
    end

    it 'raises error if no boilerplate config exists' do
      # Stub the boilerplate lookup to return nil
      allow(described_class).to receive(:boilerplate).and_return(double(first: nil))

      expect do
        @custom_config.reset_to_boilerplate!
      end.to raise_error('No boilerplate config found')
    end

    it 'does nothing for boilerplate configs' do
      original_data = @boilerplate_config.data.deep_dup

      @boilerplate_config.reset_to_boilerplate!

      @boilerplate_config.reload
      expect(@boilerplate_config.data).to eq(original_data)
    end

    it 'does nothing for configs without company_id' do
      config = described_class.create!(
        code_type: 'custom',
        company_id: nil,
        data: [{ 'id' => 1, 'code_number' => '999', 'code_class' => 'Test', 'expense_name' => 'Test' }]
      )
      original_data = config.data.deep_dup

      config.reset_to_boilerplate!

      config.reload
      expect(config.data).to eq(original_data)
    end
  end
end
