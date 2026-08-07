require 'rails_helper'

RSpec.describe TaxFieldValidator do
  let(:record) { instance_double(TaxProfile, errors: errors, attributes: attributes) }
  let(:errors) { instance_double(ActiveModel::Errors) }
  let(:attributes) { {} }

  def setup_record_methods(data_methods = {})
    data_methods.each { |method, return_value| allow(record).to receive(method).and_return(return_value) }
    allow(errors).to receive(:add)
    # Mock attributes method to return the data fields
    attributes_hash = data_methods.keys.to_h { |key| [key.to_s, data_methods[key]] }
    allow(record).to receive(:attributes).and_return(attributes_hash)
  end

  describe '#validate!' do
    context 'for employee payee type' do
      let(:validator) { described_class.new(record, 'employee') }

      it 'does not add errors with valid data' do
        setup_record_methods(w4_data: { 'filing_status' => 'single' }, state_data: { 'res_state_code' => 'CA' },
                             ny_state_data: {})
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).not_to have_received(:add)
      end

      it 'adds error for missing filing_status' do
        setup_record_methods(w4_data: {}, state_data: { 'res_state_code' => 'CA' }, ny_state_data: {})
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).to have_received(:add).with(:w4_data, 'is missing required key: filing_status')
      end

      it 'adds error for missing res_state_code' do
        setup_record_methods(w4_data: { 'filing_status' => 'single' }, state_data: {}, ny_state_data: {})
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).to have_received(:add).with(:state_data, 'is missing required key: res_state_code')
      end

      it 'adds error for disallowed field' do
        setup_record_methods(w9_data: { 'name' => 'Test' }, w4_data: { 'filing_status' => 'single' },
                             state_data: { 'res_state_code' => 'CA' }, ny_state_data: {})
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).to have_received(:add).with(:w9_data, 'is not allowed for employee')
      end

      it 'adds error for invalid key' do
        setup_record_methods(w4_data: { 'filing_status' => 'single', 'invalid_key' => 'value' },
                             state_data: { 'res_state_code' => 'CA' }, ny_state_data: {})
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).to have_received(:add).with(:w4_data, 'contains invalid key: invalid_key')
      end

      it 'validates NY state data' do
        setup_record_methods(w4_data: { 'filing_status' => 'single' }, state_data: { 'res_state_code' => 'CA' },
                             ny_state_data: { 'ny_filing_status' => 'single' })
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).to have_received(:add).with(:ny_state_data, 'is missing required key: ny_allowances')
      end
    end

    %w[loanout vendor contractor].each do |payee_type|
      context "for #{payee_type} payee type" do
        let(:validator) { described_class.new(record, payee_type) }

        it 'validates with valid data' do
          setup_record_methods(w9_data: { 'name' => "Test #{payee_type.capitalize}",
                                          'federal_tax_classification' => 'corporation' })
          allow(errors).to receive(:add)
          validator.validate!
          expect(errors).not_to have_received(:add)
        end
      end
    end

    context 'for loanout payee type' do
      let(:validator) { described_class.new(record, 'loanout') }

      it 'adds errors for missing required fields' do
        setup_record_methods(w9_data: {})
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).to have_received(:add).with(:w9_data, 'is missing required key: name')
        expect(errors).to have_received(:add).with(:w9_data, 'is missing required key: federal_tax_classification')
      end

      it 'adds error for disallowed field' do
        setup_record_methods(w4_data: { 'filing_status' => 'single' },
                             w9_data: { 'name' => 'Test',
                                        'federal_tax_classification' => 'corporation' })
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).to have_received(:add).with(:w4_data, 'is not allowed for loanout')
      end
    end

    context 'for unknown payee type' do
      let(:validator) { described_class.new(record, 'unknown') }

      it 'does not validate any fields' do
        setup_record_methods
        allow(errors).to receive(:add)
        validator.validate!
        expect(errors).not_to have_received(:add)
      end
    end
  end

  describe '#validate_allowed_fields' do
    let(:validator) { described_class.new(record, 'employee') }

    it 'adds error for disallowed field with data' do
      setup_record_methods(w4_data: {}, state_data: {}, ny_state_data: {}, w9_data: { 'name' => 'Test' })
      allow(errors).to receive(:add)
      validator.validate_allowed_fields
      expect(errors).to have_received(:add).with(:w9_data, 'is not allowed for employee')
    end
  end

  describe '#validate_ny_state_data' do
    let(:validator) { described_class.new(record, 'employee') }

    it 'adds error for missing NY required fields' do
      setup_record_methods(ny_state_data: { 'ny_filing_status' => 'single' })
      allow(errors).to receive(:add)
      validator.send(:validate_ny_state_data)
      expect(errors).to have_received(:add).with(:ny_state_data, 'is missing required key: ny_allowances')
    end
  end

  describe '#ny_state_data_present?' do
    let(:validator) { described_class.new(record, 'employee') }

    it 'returns true when payee is employee and has NY state data' do
      setup_record_methods(ny_state_data: { 'ny_filing_status' => 'single' })
      expect(validator.send(:ny_state_data_present?)).to be true
    end

    it 'returns false when payee is employee but has no NY state data' do
      setup_record_methods(ny_state_data: {})
      expect(validator.send(:ny_state_data_present?)).to be false
    end

    it 'returns false when payee is not employee' do
      validator = described_class.new(record, 'contractor')
      setup_record_methods(ny_state_data: { 'ny_filing_status' => 'single' })
      expect(validator.send(:ny_state_data_present?)).to be false
    end
  end
end
